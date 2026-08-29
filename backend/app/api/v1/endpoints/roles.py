"""
Roles & Permissions Endpoints
"""

from fastapi import APIRouter, Depends
from app.core.rbac import require_authenticated_user, ROLE_PERMISSIONS, CLEARANCE_HIERARCHY

router = APIRouter()


@router.get("")
async def list_roles(user=Depends(require_authenticated_user)):
    return [
        {
            "role": "Super Admin",
            "name_fa": "مدیر ارشد سامانه",
            "description": "دسترسی نامحدود به تمامی بخش‌ها، کاربران، مدل‌ها و تنظیمات امنیتی",
            "permissions": ["*"],
        },
        {
            "role": "Knowledge Manager",
            "name_fa": "مدیر پایگاه دانش",
            "description": "بارگذاری، ویرایش، حذف و بازنمایه‌سازی مستندات و سؤالات بی‌پاسخ",
            "permissions": ROLE_PERMISSIONS["Knowledge Manager"],
        },
        {
            "role": "AI Manager",
            "name_fa": "مدیر مدل‌ها و RAG",
            "description": "مدیریت ارائه‌دهندگان هوش مصنوعی، تنظیم پارامترهای بازیابی، آستانه ضدتوهم",
            "permissions": ROLE_PERMISSIONS["AI Manager"],
        },
        {
            "role": "Auditor",
            "name_fa": "حسابرس و ناظر امنیتی",
            "description": "مشاهده لاگ‌های امنیتی، تاریخچه تغییرات، گزارش‌های آماری و تحلیل نرخ پاسخ",
            "permissions": ROLE_PERMISSIONS["Auditor"],
        },
    ]


@router.get("/clearance-levels")
async def list_clearance_levels(user=Depends(require_authenticated_user)):
    return [
        {"level": "Public", "title": "عمومی (Public)", "rank": 1, "description": "قابل مشاهده برای تمامی کاربران و ویجت وب"},
        {"level": "Internal", "title": "داخلی سازمان (Internal)", "rank": 2, "description": "کارکنان و اعضای مجاز سازمان"},
        {"level": "Restricted", "title": "محرمانه محدود (Restricted)", "rank": 3, "description": "فقط مدیران بخش و نقش‌های ارشد"},
        {"level": "Confidential", "title": "به‌کلی سری (Confidential)", "rank": 4, "description": "فقط مدیران ارشد با دسترسی فوق‌العاده"},
    ]
