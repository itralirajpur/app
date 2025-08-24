from fastapi import FastAPI, APIRouter, HTTPException, Query, Body
from fastapi.responses import FileResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter, A4
from reportlab.lib import colors
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
import io
import base64
import barcode
from barcode.writer import ImageWriter
from PIL import Image

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Data Models
class Patient(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    phone_number: str
    age: int
    gender: str
    address: str
    email: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PatientCreate(BaseModel):
    name: str
    phone_number: str
    age: int
    gender: str
    address: str
    email: Optional[str] = None

class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    role: str  # technician, pathologist, admin
    email: str
    phone: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    name: str
    role: str
    email: str
    phone: str

class Test(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    reference_range_min: float
    reference_range_max: float
    unit: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TestCreate(BaseModel):
    name: str
    reference_range_min: float
    reference_range_max: float
    unit: str

class Sample(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    patient_id: str
    barcode: str = Field(default_factory=lambda: str(uuid.uuid4())[:8].upper())
    sample_type: str
    collection_date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    status: str = "collected"  # collected, tested, approved, completed
    technician_id: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class SampleCreate(BaseModel):
    patient_id: str
    sample_type: str
    technician_id: str

class TestResult(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    sample_id: str
    test_id: str
    value: float
    status: str = "pending"  # pending, approved
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TestResultCreate(BaseModel):
    sample_id: str
    test_id: str
    value: float
    notes: Optional[str] = None

class TestResultUpdate(BaseModel):
    value: float
    notes: Optional[str] = None

class Report(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    sample_id: str
    patient_id: str
    doctor_name: str
    report_date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    status: str = "pending"  # pending, approved, completed
    pathologist_id: Optional[str] = None
    pdf_url: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ReportCreate(BaseModel):
    sample_id: str
    patient_id: str
    doctor_name: str

class ReportApproval(BaseModel):
    pathologist_id: str
    status: str  # approved, rejected

# Helper functions
def generate_barcode_image(barcode_data: str) -> str:
    """Generate Code 128 barcode and return base64 string"""
    code128 = barcode.get_barcode_class('code128')
    barcode_instance = code128(barcode_data, writer=ImageWriter())
    
    buffer = io.BytesIO()
    barcode_instance.write(buffer)
    buffer.seek(0)
    
    # Convert to base64
    barcode_base64 = base64.b64encode(buffer.getvalue()).decode()
    return f"data:image/png;base64,{barcode_base64}"

def prepare_for_mongo(data):
    """Convert datetime objects to ISO strings for MongoDB storage"""
    if isinstance(data, dict):
        result = {}
        for key, value in data.items():
            if isinstance(value, datetime):
                result[key] = value.isoformat()
            elif isinstance(value, dict):
                result[key] = prepare_for_mongo(value)
            else:
                result[key] = value
        return result
    return data

def parse_from_mongo(data):
    """Parse datetime strings back from MongoDB"""
    if isinstance(data, dict):
        result = {}
        for key, value in data.items():
            if isinstance(value, str) and key.endswith(('_at', '_date')):
                try:
                    result[key] = datetime.fromisoformat(value.replace('Z', '+00:00'))
                except:
                    result[key] = value
            elif isinstance(value, dict):
                result[key] = parse_from_mongo(value)
            else:
                result[key] = value
        return result
    return data

# API Routes

# Patients
@api_router.post("/patients", response_model=Patient)
async def create_patient(patient: PatientCreate):
    patient_dict = prepare_for_mongo(Patient(**patient.dict()).dict())
    await db.patients.insert_one(patient_dict)
    return Patient(**patient_dict)

@api_router.get("/patients", response_model=List[Patient])
async def get_patients():
    patients = await db.patients.find().to_list(1000)
    return [Patient(**parse_from_mongo(patient)) for patient in patients]

@api_router.get("/patients/{patient_id}", response_model=Patient)
async def get_patient(patient_id: str):
    patient = await db.patients.find_one({"id": patient_id})
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return Patient(**parse_from_mongo(patient))

# Users
@api_router.post("/users", response_model=User)
async def create_user(user: UserCreate):
    user_dict = prepare_for_mongo(User(**user.dict()).dict())
    await db.users.insert_one(user_dict)
    return User(**user_dict)

@api_router.get("/users", response_model=List[User])
async def get_users():
    users = await db.users.find().to_list(1000)
    return [User(**parse_from_mongo(user)) for user in users]

@api_router.get("/users/role/{role}", response_model=List[User])
async def get_users_by_role(role: str):
    users = await db.users.find({"role": role}).to_list(1000)
    return [User(**parse_from_mongo(user)) for user in users]

# Tests
@api_router.post("/tests", response_model=Test)
async def create_test(test: TestCreate):
    test_dict = prepare_for_mongo(Test(**test.dict()).dict())
    await db.tests.insert_one(test_dict)
    return Test(**test_dict)

@api_router.get("/tests", response_model=List[Test])
async def get_tests():
    tests = await db.tests.find().to_list(1000)
    return [Test(**parse_from_mongo(test)) for test in tests]

# Samples
@api_router.post("/samples", response_model=Dict[str, Any])
async def create_sample(sample: SampleCreate):
    sample_obj = Sample(**sample.dict())
    sample_dict = prepare_for_mongo(sample_obj.dict())
    await db.samples.insert_one(sample_dict)
    
    # Generate barcode image
    barcode_image = generate_barcode_image(sample_obj.barcode)
    
    return {
        "sample": Sample(**sample_dict),
        "barcode_image": barcode_image
    }

@api_router.get("/samples", response_model=List[Sample])
async def get_samples():
    samples = await db.samples.find().to_list(1000)
    return [Sample(**parse_from_mongo(sample)) for sample in samples]

@api_router.get("/samples/{sample_id}", response_model=Sample)
async def get_sample(sample_id: str):
    sample = await db.samples.find_one({"id": sample_id})
    if not sample:
        raise HTTPException(status_code=404, detail="Sample not found")
    return Sample(**parse_from_mongo(sample))

@api_router.get("/samples/{sample_id}/barcode")
async def get_sample_barcode(sample_id: str):
    sample = await db.samples.find_one({"id": sample_id})
    if not sample:
        raise HTTPException(status_code=404, detail="Sample not found")
    
    barcode_image = generate_barcode_image(sample["barcode"])
    return {"barcode_image": barcode_image, "barcode": sample["barcode"]}

# Test Results
@api_router.post("/test-results", response_model=TestResult)
async def create_test_result(test_result: TestResultCreate):
    test_result_dict = prepare_for_mongo(TestResult(**test_result.dict()).dict())
    await db.test_results.insert_one(test_result_dict)
    
    # Update sample status to tested
    await db.samples.update_one(
        {"id": test_result.sample_id},
        {"$set": {"status": "tested"}}
    )
    
    return TestResult(**test_result_dict)

@api_router.get("/test-results/sample/{sample_id}", response_model=List[Dict[str, Any]])
async def get_test_results_by_sample(sample_id: str):
    test_results = await db.test_results.find({"sample_id": sample_id}).to_list(1000)
    
    # Enrich with test details
    enriched_results = []
    for result in test_results:
        test = await db.tests.find_one({"id": result["test_id"]})
        enriched_result = {
            **parse_from_mongo(result),
            "test_name": test["name"] if test else "Unknown",
            "test_unit": test["unit"] if test else "",
            "reference_range_min": test["reference_range_min"] if test else 0,
            "reference_range_max": test["reference_range_max"] if test else 0
        }
        enriched_results.append(enriched_result)
    
    return enriched_results

@api_router.put("/test-results/{result_id}", response_model=TestResult)
async def update_test_result(result_id: str, update_data: TestResultUpdate):
    update_dict = prepare_for_mongo({
        **update_data.dict(),
        "updated_at": datetime.now(timezone.utc)
    })
    
    result = await db.test_results.update_one(
        {"id": result_id},
        {"$set": update_dict}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Test result not found")
    
    updated_result = await db.test_results.find_one({"id": result_id})
    return TestResult(**parse_from_mongo(updated_result))

# Reports
@api_router.post("/reports", response_model=Report)
async def create_report(report: ReportCreate):
    report_dict = prepare_for_mongo(Report(**report.dict()).dict())
    await db.reports.insert_one(report_dict)
    return Report(**report_dict)

@api_router.get("/reports", response_model=List[Dict[str, Any]])
async def get_reports():
    reports = await db.reports.find().to_list(1000)
    
    # Enrich with patient details
    enriched_reports = []
    for report in reports:
        patient = await db.patients.find_one({"id": report["patient_id"]})
        sample = await db.samples.find_one({"id": report["sample_id"]})
        
        enriched_report = {
            **parse_from_mongo(report),
            "patient_name": patient["name"] if patient else "Unknown",
            "patient_phone": patient["phone_number"] if patient else "",
            "sample_barcode": sample["barcode"] if sample else ""
        }
        enriched_reports.append(enriched_report)
    
    return enriched_reports

@api_router.put("/reports/{report_id}/approve", response_model=Report)
async def approve_report(report_id: str, approval: ReportApproval):
    update_data = {
        "status": approval.status,
        "pathologist_id": approval.pathologist_id
    }
    
    result = await db.reports.update_one(
        {"id": report_id},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Report not found")
    
    # Update sample status
    if approval.status == "approved":
        report = await db.reports.find_one({"id": report_id})
        await db.samples.update_one(
            {"id": report["sample_id"]},
            {"$set": {"status": "approved"}}
        )
    
    updated_report = await db.reports.find_one({"id": report_id})
    return Report(**parse_from_mongo(updated_report))

@api_router.get("/reports/{report_id}/pdf")
async def generate_report_pdf(report_id: str):
    # Get report data
    report = await db.reports.find_one({"id": report_id})
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    patient = await db.patients.find_one({"id": report["patient_id"]})
    sample = await db.samples.find_one({"id": report["sample_id"]})
    test_results = await db.test_results.find({"sample_id": report["sample_id"]}).to_list(1000)
    
    # Create PDF
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4)
    story = []
    
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=20,
        spaceAfter=30,
        alignment=TA_CENTER
    )
    
    # Title
    story.append(Paragraph("BLOOD TEST REPORT", title_style))
    story.append(Spacer(1, 20))
    
    # Patient Info
    patient_data = [
        ["Patient Name:", patient["name"] if patient else "N/A"],
        ["Patient ID:", patient["id"] if patient else "N/A"],
        ["Phone Number:", patient["phone_number"] if patient else "N/A"],
        ["Age:", str(patient["age"]) if patient else "N/A"],
        ["Gender:", patient["gender"] if patient else "N/A"],
        ["Doctor Name:", report["doctor_name"]],
        ["Report Date:", report["report_date"][:10] if isinstance(report["report_date"], str) else str(report["report_date"])[:10]],
        ["Sample Barcode:", sample["barcode"] if sample else "N/A"]
    ]
    
    patient_table = Table(patient_data, colWidths=[2*inch, 3*inch])
    patient_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.lightgrey),
        ('TEXTCOLOR', (0, 0), (-1, -1), colors.black),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 12),
        ('BACKGROUND', (1, 0), (1, -1), colors.white),
        ('GRID', (0, 0), (-1, -1), 1, colors.black)
    ]))
    
    story.append(patient_table)
    story.append(Spacer(1, 30))
    
    # Test Results
    story.append(Paragraph("TEST RESULTS", styles['Heading2']))
    story.append(Spacer(1, 10))
    
    # Prepare test results data
    results_data = [["Test Name", "Result", "Unit", "Reference Range", "Status"]]
    
    for result in test_results:
        test = await db.tests.find_one({"id": result["test_id"]})
        if test:
            ref_range = f"{test['reference_range_min']} - {test['reference_range_max']}"
            status = "Normal" if test['reference_range_min'] <= result['value'] <= test['reference_range_max'] else "Abnormal"
            results_data.append([
                test["name"],
                str(result["value"]),
                test["unit"],
                ref_range,
                status
            ])
    
    if len(results_data) > 1:
        results_table = Table(results_data, colWidths=[2*inch, 1*inch, 1*inch, 1.5*inch, 1*inch])
        results_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.grey),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 12),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
            ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
            ('GRID', (0, 0), (-1, -1), 1, colors.black)
        ]))
        story.append(results_table)
    else:
        story.append(Paragraph("No test results available.", styles['Normal']))
    
    story.append(Spacer(1, 30))
    story.append(Paragraph("This report is electronically generated and verified.", styles['Italic']))
    
    doc.build(story)
    buffer.seek(0)
    
    # Save PDF and return
    pdf_data = buffer.getvalue()
    pdf_base64 = base64.b64encode(pdf_data).decode()
    
    return {
        "pdf_base64": pdf_base64,
        "filename": f"report_{report_id}_{patient['name'].replace(' ', '_')}.pdf"
    }

# Dashboard Stats
@api_router.get("/dashboard/stats")
async def get_dashboard_stats():
    total_patients = await db.patients.count_documents({})
    total_samples = await db.samples.count_documents({})
    pending_reports = await db.reports.count_documents({"status": "pending"})
    approved_reports = await db.reports.count_documents({"status": "approved"})
    
    # Recent samples
    recent_samples = await db.samples.find().sort("created_at", -1).limit(5).to_list(5)
    
    # Enrich recent samples with patient info
    enriched_samples = []
    for sample in recent_samples:
        patient = await db.patients.find_one({"id": sample["patient_id"]})
        enriched_sample = {
            **parse_from_mongo(sample),
            "patient_name": patient["name"] if patient else "Unknown"
        }
        enriched_samples.append(enriched_sample)
    
    return {
        "total_patients": total_patients,
        "total_samples": total_samples,
        "pending_reports": pending_reports,
        "approved_reports": approved_reports,
        "recent_samples": enriched_samples
    }

# Initialize default data
@api_router.post("/initialize")
async def initialize_default_data():
    # Check if already initialized
    user_count = await db.users.count_documents({})
    if user_count > 0:
        return {"message": "Already initialized"}
    
    # Create default users
    default_users = [
        UserCreate(name="Lab Technician", role="technician", email="tech@lab.com", phone="1234567890"),
        UserCreate(name="Dr. Pathologist", role="pathologist", email="patho@lab.com", phone="1234567891"),
        UserCreate(name="Lab Admin", role="admin", email="admin@lab.com", phone="1234567892")
    ]
    
    for user_data in default_users:
        user_dict = prepare_for_mongo(User(**user_data.dict()).dict())
        await db.users.insert_one(user_dict)
    
    # Create default tests
    default_tests = [
        TestCreate(name="Hemoglobin", reference_range_min=12.0, reference_range_max=16.0, unit="g/dL"),
        TestCreate(name="White Blood Cell Count", reference_range_min=4000, reference_range_max=11000, unit="/mcL"),
        TestCreate(name="Platelet Count", reference_range_min=150000, reference_range_max=450000, unit="/mcL"),
        TestCreate(name="Blood Glucose", reference_range_min=70, reference_range_max=100, unit="mg/dL"),
        TestCreate(name="Cholesterol Total", reference_range_min=0, reference_range_max=200, unit="mg/dL"),
        TestCreate(name="Blood Urea Nitrogen", reference_range_min=7, reference_range_max=20, unit="mg/dL")
    ]
    
    for test_data in default_tests:
        test_dict = prepare_for_mongo(Test(**test_data.dict()).dict())
        await db.tests.insert_one(test_dict)
    
    return {"message": "Default data initialized successfully"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()