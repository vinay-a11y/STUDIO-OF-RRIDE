from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'your-secret-key-change-in-production')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_DAYS = 30

security = HTTPBearer()

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# ============ MODELS ============

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    mobile: str
    password_hash: str
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    addresses: List[dict] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserRegister(BaseModel):
    mobile: str
    password: str
    name: Optional[str] = None
    email: Optional[EmailStr] = None

class UserLogin(BaseModel):
    mobile: str
    password: str

class BikeCompatibility(BaseModel):
    model_config = ConfigDict(extra="ignore")
    brand: str  # KTM, BMW, Royal Enfield, Yamaha
    model: str  # Duke 390, Duke 250, etc.
    variant: str  # 2023, 2024, BS6, etc.

class Product(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    category: str  # Performance, Safety Gear, Pro Spares, Accessories
    brand: str
    price: float
    original_price: Optional[float] = None
    description: str
    specifications: dict = {}
    image_url: str
    images: List[str] = []
    stock: int = 0
    compatibility: List[BikeCompatibility] = []  # Compatible bikes
    installation_difficulty: str = "Medium"  # Easy, Medium, Hard
    warranty: str = "1 Year"
    rating: float = 4.5
    reviews_count: int = 0
    is_best_seller: bool = False
    is_new_arrival: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CartItem(BaseModel):
    model_config = ConfigDict(extra="ignore")
    product_id: str
    quantity: int = 1
    selected_compatibility: Optional[BikeCompatibility] = None

class Cart(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    items: List[CartItem] = []
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class OrderItem(BaseModel):
    product_id: str
    product_name: str
    quantity: int
    price: float
    compatibility: Optional[BikeCompatibility] = None

class Order(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    items: List[OrderItem]
    total_amount: float
    shipping_address: dict
    payment_method: str  # razorpay, cod
    payment_status: str = "pending"  # pending, completed, failed
    order_status: str = "placed"  # placed, processing, shipped, delivered, cancelled
    razorpay_order_id: Optional[str] = None
    razorpay_payment_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# ============ AUTH HELPERS ============

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(days=ACCESS_TOKEN_EXPIRE_DAYS)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid authentication")
        
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        return User(**user)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid authentication")

# ============ AUTH ROUTES ============

@api_router.post("/auth/register")
async def register(user_data: UserRegister):
    # Check if user exists
    existing = await db.users.find_one({"mobile": user_data.mobile})
    if existing:
        raise HTTPException(status_code=400, detail="Mobile number already registered")
    
    user = User(
        mobile=user_data.mobile,
        password_hash=hash_password(user_data.password),
        name=user_data.name,
        email=user_data.email
    )
    
    doc = user.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.users.insert_one(doc)
    
    token = create_access_token({"sub": user.id})
    return {"token": token, "user": {"id": user.id, "mobile": user.mobile, "name": user.name}}

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"mobile": credentials.mobile}, {"_id": 0})
    if not user or not verify_password(credentials.password, user['password_hash']):
        raise HTTPException(status_code=401, detail="Invalid mobile or password")
    
    token = create_access_token({"sub": user['id']})
    return {"token": token, "user": {"id": user['id'], "mobile": user['mobile'], "name": user.get('name')}}

@api_router.get("/auth/me")
async def get_me(current_user: User = Depends(get_current_user)):
    return {"id": current_user.id, "mobile": current_user.mobile, "name": current_user.name, "email": current_user.email}

# ============ PRODUCTS ROUTES ============

@api_router.get("/products")
async def get_products(
    category: Optional[str] = None,
    brand: Optional[str] = None,
    bike_brand: Optional[str] = None,
    bike_model: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    sort_by: Optional[str] = None,
    best_sellers: Optional[bool] = None,
    new_arrivals: Optional[bool] = None
):
    query = {}
    
    if category:
        query["category"] = category
    if brand:
        query["brand"] = brand
    if bike_brand:
        query["compatibility.brand"] = bike_brand
    if bike_model:
        query["compatibility.model"] = bike_model
    if min_price or max_price:
        query["price"] = {}
        if min_price:
            query["price"]["$gte"] = min_price
        if max_price:
            query["price"]["$lte"] = max_price
    if best_sellers:
        query["is_best_seller"] = True
    if new_arrivals:
        query["is_new_arrival"] = True
    
    sort = None
    if sort_by == "price_low":
        sort = [("price", 1)]
    elif sort_by == "price_high":
        sort = [("price", -1)]
    elif sort_by == "newest":
        sort = [("created_at", -1)]
    elif sort_by == "popularity":
        sort = [("reviews_count", -1)]
    
    products = await db.products.find(query, {"_id": 0}).sort(sort if sort else [("created_at", -1)]).to_list(100)
    return products

@api_router.get("/products/{product_id}")
async def get_product(product_id: str):
    product = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

@api_router.get("/categories")
async def get_categories():
    return [
        {"name": "Performance", "slug": "performance", "image": "https://images.unsplash.com/photo-1761583780521-7723c3569361?crop=entropy&cs=srgb&fm=jpg&q=85"},
        {"name": "Safety Gear", "slug": "safety_gear", "image": "https://images.unsplash.com/photo-1611004061856-ccc3cbe944b2?crop=entropy&cs=srgb&fm=jpg&q=85"},
        {"name": "Pro Spares", "slug": "pro_spares", "image": "https://images.unsplash.com/photo-1633281256183-c0f106f70d76?crop=entropy&cs=srgb&fm=jpg&q=85"},
        {"name": "Accessories", "slug": "accessories", "image": "https://images.unsplash.com/photo-1649027421785-6827863f0891?crop=entropy&cs=srgb&fm=jpg&q=85"}
    ]

# ============ BIKES ROUTES ============

@api_router.get("/bikes/brands")
async def get_bike_brands():
    return [
        {"name": "KTM", "logo": "https://images.unsplash.com/photo-1629501195688-f3b0254b333e?crop=entropy&cs=srgb&fm=jpg&q=85"},
        {"name": "BMW", "logo": "https://images.unsplash.com/photo-1734772001763-d01925bd5734?crop=entropy&cs=srgb&fm=jpg&q=85"},
        {"name": "Royal Enfield", "logo": "https://images.unsplash.com/photo-1736316407805-8dd5e2229860?crop=entropy&cs=srgb&fm=jpg&q=85"},
        {"name": "Yamaha", "logo": "https://images.unsplash.com/photo-1578047798395-2cbf6263c467?crop=entropy&cs=srgb&fm=jpg&q=85"}
    ]

@api_router.get("/bikes/models/{brand}")
async def get_bike_models(brand: str):
    models_map = {
        "KTM": ["Duke 390", "Duke 250", "RC 390", "Adventure 390"],
        "BMW": ["G 310 R", "G 310 GS", "S 1000 RR", "R 1250 GS"],
        "Royal Enfield": ["Classic 350", "Meteor 350", "Himalayan", "Interceptor 650"],
        "Yamaha": ["MT-15", "R15 V4", "FZ-S", "YZF R1"]
    }
    return models_map.get(brand, [])

@api_router.get("/bikes/variants/{brand}/{model}")
async def get_bike_variants(brand: str, model: str):
    return ["2024", "2023", "2022", "BS6"]

# ============ CART ROUTES ============

@api_router.get("/cart")
async def get_cart(current_user: User = Depends(get_current_user)):
    cart = await db.carts.find_one({"user_id": current_user.id}, {"_id": 0})
    if not cart:
        return {"items": []}
    
    # Populate product details
    enriched_items = []
    for item in cart.get('items', []):
        product = await db.products.find_one({"id": item['product_id']}, {"_id": 0})
        if product:
            enriched_items.append({
                **item,
                "product": product
            })
    
    return {**cart, "items": enriched_items}

@api_router.post("/cart/add")
async def add_to_cart(item: CartItem, current_user: User = Depends(get_current_user)):
    cart = await db.carts.find_one({"user_id": current_user.id})
    
    if not cart:
        cart = Cart(user_id=current_user.id, items=[item.model_dump()]).model_dump()
        cart['updated_at'] = cart['updated_at'].isoformat()
        await db.carts.insert_one(cart)
    else:
        # Check if product already in cart
        existing_item = None
        for i, cart_item in enumerate(cart.get('items', [])):
            if cart_item['product_id'] == item.product_id:
                existing_item = i
                break
        
        if existing_item is not None:
            cart['items'][existing_item]['quantity'] += item.quantity
        else:
            cart['items'].append(item.model_dump())
        
        cart['updated_at'] = datetime.now(timezone.utc).isoformat()
        await db.carts.update_one({"user_id": current_user.id}, {"$set": cart})
    
    return {"message": "Item added to cart"}

@api_router.post("/cart/update")
async def update_cart_item(product_id: str, quantity: int, current_user: User = Depends(get_current_user)):
    cart = await db.carts.find_one({"user_id": current_user.id})
    if not cart:
        raise HTTPException(status_code=404, detail="Cart not found")
    
    for item in cart['items']:
        if item['product_id'] == product_id:
            item['quantity'] = quantity
            break
    
    cart['updated_at'] = datetime.now(timezone.utc).isoformat()
    await db.carts.update_one({"user_id": current_user.id}, {"$set": cart})
    return {"message": "Cart updated"}

@api_router.delete("/cart/remove/{product_id}")
async def remove_from_cart(product_id: str, current_user: User = Depends(get_current_user)):
    cart = await db.carts.find_one({"user_id": current_user.id})
    if not cart:
        raise HTTPException(status_code=404, detail="Cart not found")
    
    cart['items'] = [item for item in cart['items'] if item['product_id'] != product_id]
    cart['updated_at'] = datetime.now(timezone.utc).isoformat()
    await db.carts.update_one({"user_id": current_user.id}, {"$set": cart})
    return {"message": "Item removed"}

# ============ ORDERS ROUTES ============

@api_router.post("/orders/create")
async def create_order(order_data: dict, current_user: User = Depends(get_current_user)):
    order = Order(
        user_id=current_user.id,
        items=order_data['items'],
        total_amount=order_data['total_amount'],
        shipping_address=order_data['shipping_address'],
        payment_method=order_data['payment_method']
    )
    
    doc = order.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    await db.orders.insert_one(doc)
    
    # Clear cart
    await db.carts.delete_one({"user_id": current_user.id})
    
    return order.model_dump()

@api_router.get("/orders")
async def get_orders(current_user: User = Depends(get_current_user)):
    orders = await db.orders.find({"user_id": current_user.id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return orders

@api_router.get("/orders/{order_id}")
async def get_order(order_id: str, current_user: User = Depends(get_current_user)):
    order = await db.orders.find_one({"id": order_id, "user_id": current_user.id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

# ============ RAZORPAY ROUTES ============

@api_router.post("/payment/create-order")
async def create_razorpay_order(amount: float, current_user: User = Depends(get_current_user)):
    # Return Razorpay order details for frontend
    return {
        "key_id": os.environ.get('RAZORPAY_KEY_ID'),
        "amount": int(amount * 100),  # Convert to paise
        "currency": "INR"
    }

@api_router.post("/payment/verify")
async def verify_payment(payment_data: dict, current_user: User = Depends(get_current_user)):
    # In production, verify signature here
    return {"status": "success"}

# ============ SEED DATA ============

@api_router.post("/seed")
async def seed_database():
    # Check if already seeded
    existing = await db.products.count_documents({})
    if existing > 0:
        return {"message": "Database already seeded"}
    
    # Seed products
    products = [
        {
            "id": str(uuid.uuid4()),
            "name": "Performance Exhaust System",
            "category": "Performance",
            "brand": "Akrapovic",
            "price": 25999,
            "original_price": 32999,
            "description": "Premium titanium exhaust system for enhanced performance and sound",
            "specifications": {"material": "Titanium", "weight": "2.5kg", "power_gain": "+5HP"},
            "image_url": "https://images.unsplash.com/photo-1620937843955-a177ceba979e?crop=entropy&cs=srgb&fm=jpg&q=85",
            "images": [],
            "stock": 15,
            "compatibility": [
                {"brand": "KTM", "model": "Duke 390", "variant": "2024"},
                {"brand": "KTM", "model": "Duke 390", "variant": "2023"}
            ],
            "installation_difficulty": "Hard",
            "warranty": "2 Years",
            "rating": 4.8,
            "reviews_count": 124,
            "is_best_seller": True,
            "is_new_arrival": False,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Premium Full Face Helmet",
            "category": "Safety Gear",
            "brand": "AGV",
            "price": 18999,
            "original_price": 24999,
            "description": "DOT certified full face helmet with aerodynamic design",
            "specifications": {"shell": "Carbon Fiber", "weight": "1.3kg", "certification": "DOT, ECE"},
            "image_url": "https://images.unsplash.com/photo-1611004061856-ccc3cbe944b2?crop=entropy&cs=srgb&fm=jpg&q=85",
            "images": [],
            "stock": 30,
            "compatibility": [
                {"brand": "KTM", "model": "Duke 390", "variant": "2024"},
                {"brand": "BMW", "model": "G 310 R", "variant": "2024"},
                {"brand": "Royal Enfield", "model": "Classic 350", "variant": "2024"},
                {"brand": "Yamaha", "model": "MT-15", "variant": "2024"}
            ],
            "installation_difficulty": "Easy",
            "warranty": "1 Year",
            "rating": 4.7,
            "reviews_count": 89,
            "is_best_seller": True,
            "is_new_arrival": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Chain & Sprocket Kit",
            "category": "Pro Spares",
            "brand": "DID",
            "price": 4599,
            "original_price": 5999,
            "description": "Heavy duty chain and sprocket kit for long lasting performance",
            "specifications": {"chain_type": "O-Ring", "links": "120", "material": "Steel"},
            "image_url": "https://images.unsplash.com/photo-1633281256183-c0f106f70d76?crop=entropy&cs=srgb&fm=jpg&q=85",
            "images": [],
            "stock": 45,
            "compatibility": [
                {"brand": "KTM", "model": "Duke 250", "variant": "2024"},
                {"brand": "KTM", "model": "Duke 250", "variant": "2023"},
                {"brand": "Yamaha", "model": "MT-15", "variant": "2024"}
            ],
            "installation_difficulty": "Medium",
            "warranty": "6 Months",
            "rating": 4.6,
            "reviews_count": 67,
            "is_best_seller": False,
            "is_new_arrival": False,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "name": "LED Headlight Bulb",
            "category": "Accessories",
            "brand": "Philips",
            "price": 1299,
            "original_price": 1799,
            "description": "High intensity LED headlight bulb with white light",
            "specifications": {"brightness": "6000K", "power": "30W", "type": "H4"},
            "image_url": "https://images.unsplash.com/photo-1649027421785-6827863f0891?crop=entropy&cs=srgb&fm=jpg&q=85",
            "images": [],
            "stock": 100,
            "compatibility": [
                {"brand": "KTM", "model": "Duke 390", "variant": "2024"},
                {"brand": "Royal Enfield", "model": "Classic 350", "variant": "2024"},
                {"brand": "Royal Enfield", "model": "Meteor 350", "variant": "2024"}
            ],
            "installation_difficulty": "Easy",
            "warranty": "1 Year",
            "rating": 4.5,
            "reviews_count": 156,
            "is_best_seller": False,
            "is_new_arrival": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Racing Brake Pads",
            "category": "Performance",
            "brand": "Brembo",
            "price": 3499,
            "original_price": 4299,
            "description": "High performance brake pads for superior stopping power",
            "specifications": {"material": "Ceramic", "type": "Front", "temperature_range": "0-800°C"},
            "image_url": "https://images.unsplash.com/photo-1761583780521-7723c3569361?crop=entropy&cs=srgb&fm=jpg&q=85",
            "images": [],
            "stock": 60,
            "compatibility": [
                {"brand": "BMW", "model": "G 310 R", "variant": "2024"},
                {"brand": "BMW", "model": "G 310 GS", "variant": "2024"}
            ],
            "installation_difficulty": "Medium",
            "warranty": "1 Year",
            "rating": 4.9,
            "reviews_count": 203,
            "is_best_seller": True,
            "is_new_arrival": False,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Engine Oil Filter",
            "category": "Pro Spares",
            "brand": "K&N",
            "price": 599,
            "original_price": 799,
            "description": "High flow engine oil filter for better lubrication",
            "specifications": {"type": "Cartridge", "filtration": "99%", "capacity": "Standard"},
            "image_url": "https://images.unsplash.com/photo-1633281256183-c0f106f70d76?crop=entropy&cs=srgb&fm=jpg&q=85",
            "images": [],
            "stock": 200,
            "compatibility": [
                {"brand": "Royal Enfield", "model": "Interceptor 650", "variant": "2024"},
                {"brand": "Royal Enfield", "model": "Himalayan", "variant": "2024"}
            ],
            "installation_difficulty": "Easy",
            "warranty": "3 Months",
            "rating": 4.4,
            "reviews_count": 78,
            "is_best_seller": False,
            "is_new_arrival": False,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Bar End Mirrors",
            "category": "Accessories",
            "brand": "Rizoma",
            "price": 2999,
            "original_price": 3999,
            "description": "CNC machined aluminum bar end mirrors with wide angle view",
            "specifications": {"material": "Aluminum", "adjustable": "Yes", "color": "Black"},
            "image_url": "https://images.unsplash.com/photo-1649027421785-6827863f0891?crop=entropy&cs=srgb&fm=jpg&q=85",
            "images": [],
            "stock": 35,
            "compatibility": [
                {"brand": "Yamaha", "model": "R15 V4", "variant": "2024"},
                {"brand": "KTM", "model": "RC 390", "variant": "2024"}
            ],
            "installation_difficulty": "Easy",
            "warranty": "2 Years",
            "rating": 4.6,
            "reviews_count": 42,
            "is_best_seller": False,
            "is_new_arrival": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Riding Jacket",
            "category": "Safety Gear",
            "brand": "Alpinestars",
            "price": 12999,
            "original_price": 16999,
            "description": "All-weather riding jacket with CE certified armor",
            "specifications": {"material": "Textile", "armor": "CE Level 2", "waterproof": "Yes"},
            "image_url": "https://images.unsplash.com/photo-1611004061856-ccc3cbe944b2?crop=entropy&cs=srgb&fm=jpg&q=85",
            "images": [],
            "stock": 25,
            "compatibility": [
                {"brand": "KTM", "model": "Duke 390", "variant": "2024"},
                {"brand": "BMW", "model": "G 310 R", "variant": "2024"},
                {"brand": "Royal Enfield", "model": "Classic 350", "variant": "2024"},
                {"brand": "Yamaha", "model": "MT-15", "variant": "2024"}
            ],
            "installation_difficulty": "Easy",
            "warranty": "1 Year",
            "rating": 4.8,
            "reviews_count": 112,
            "is_best_seller": True,
            "is_new_arrival": False,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
    ]
    
    await db.products.insert_many(products)
    return {"message": "Database seeded successfully", "products_count": len(products)}

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
