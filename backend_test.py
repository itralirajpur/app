#!/usr/bin/env python3
"""
Laboratory Management System Backend API Tests
Tests all CRUD operations and workflow endpoints
"""

import requests
import sys
import json
from datetime import datetime
import time

class LabAPITester:
    def __init__(self, base_url="https://pathlab-portal.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.created_ids = {
            'patients': [],
            'users': [],
            'tests': [],
            'samples': [],
            'test_results': [],
            'reports': []
        }

    def log_test(self, name, success, details=""):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED {details}")
        else:
            print(f"❌ {name} - FAILED {details}")
        return success

    def make_request(self, method, endpoint, data=None, expected_status=200):
        """Make HTTP request and return response"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=30)
            
            success = response.status_code == expected_status
            return success, response
            
        except Exception as e:
            print(f"Request failed: {str(e)}")
            return False, None

    def test_initialize_system(self):
        """Test system initialization"""
        print("\n🔧 Testing System Initialization...")
        success, response = self.make_request('POST', 'initialize', expected_status=200)
        
        if success:
            data = response.json()
            return self.log_test("Initialize System", True, f"- {data.get('message', 'Success')}")
        else:
            return self.log_test("Initialize System", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_dashboard_stats(self):
        """Test dashboard statistics"""
        print("\n📊 Testing Dashboard Stats...")
        success, response = self.make_request('GET', 'dashboard/stats')
        
        if success:
            data = response.json()
            required_fields = ['total_patients', 'total_samples', 'pending_reports', 'approved_reports', 'recent_samples']
            missing_fields = [field for field in required_fields if field not in data]
            
            if not missing_fields:
                return self.log_test("Dashboard Stats", True, f"- All fields present: {list(data.keys())}")
            else:
                return self.log_test("Dashboard Stats", False, f"- Missing fields: {missing_fields}")
        else:
            return self.log_test("Dashboard Stats", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_patient_operations(self):
        """Test patient CRUD operations"""
        print("\n👥 Testing Patient Operations...")
        
        # Test create patient
        patient_data = {
            "name": "John Doe Test",
            "phone_number": "1234567890",
            "age": 35,
            "gender": "male",
            "address": "123 Test Street, Test City",
            "email": "john.doe@test.com"
        }
        
        success, response = self.make_request('POST', 'patients', patient_data, 200)
        if success:
            patient = response.json()
            patient_id = patient.get('id')
            if patient_id:
                self.created_ids['patients'].append(patient_id)
                self.log_test("Create Patient", True, f"- ID: {patient_id}")
            else:
                return self.log_test("Create Patient", False, "- No ID returned")
        else:
            return self.log_test("Create Patient", False, f"- Status: {response.status_code if response else 'No response'}")

        # Test get all patients
        success, response = self.make_request('GET', 'patients')
        if success:
            patients = response.json()
            if isinstance(patients, list) and len(patients) > 0:
                self.log_test("Get All Patients", True, f"- Found {len(patients)} patients")
            else:
                self.log_test("Get All Patients", False, "- No patients returned")
        else:
            self.log_test("Get All Patients", False, f"- Status: {response.status_code if response else 'No response'}")

        # Test get specific patient
        if self.created_ids['patients']:
            patient_id = self.created_ids['patients'][0]
            success, response = self.make_request('GET', f'patients/{patient_id}')
            if success:
                patient = response.json()
                self.log_test("Get Specific Patient", True, f"- Name: {patient.get('name', 'Unknown')}")
            else:
                self.log_test("Get Specific Patient", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_user_operations(self):
        """Test user operations"""
        print("\n👨‍⚕️ Testing User Operations...")
        
        # Test get all users (should have default users from initialization)
        success, response = self.make_request('GET', 'users')
        if success:
            users = response.json()
            if isinstance(users, list) and len(users) > 0:
                # Store user IDs for later use
                for user in users:
                    if user.get('id'):
                        self.created_ids['users'].append(user['id'])
                self.log_test("Get All Users", True, f"- Found {len(users)} users")
            else:
                self.log_test("Get All Users", False, "- No users returned")
        else:
            self.log_test("Get All Users", False, f"- Status: {response.status_code if response else 'No response'}")

        # Test get users by role
        for role in ['technician', 'pathologist', 'admin']:
            success, response = self.make_request('GET', f'users/role/{role}')
            if success:
                users = response.json()
                self.log_test(f"Get {role.title()} Users", True, f"- Found {len(users)} {role}s")
            else:
                self.log_test(f"Get {role.title()} Users", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_test_operations(self):
        """Test laboratory test operations"""
        print("\n🧪 Testing Laboratory Test Operations...")
        
        # Test get all tests (should have default tests from initialization)
        success, response = self.make_request('GET', 'tests')
        if success:
            tests = response.json()
            if isinstance(tests, list) and len(tests) > 0:
                # Store test IDs for later use
                for test in tests:
                    if test.get('id'):
                        self.created_ids['tests'].append(test['id'])
                self.log_test("Get All Tests", True, f"- Found {len(tests)} tests")
                
                # Print test details for verification
                for test in tests[:3]:  # Show first 3 tests
                    print(f"   • {test.get('name', 'Unknown')} ({test.get('unit', 'N/A')}): {test.get('reference_range_min', 0)}-{test.get('reference_range_max', 0)}")
            else:
                self.log_test("Get All Tests", False, "- No tests returned")
        else:
            self.log_test("Get All Tests", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_sample_operations(self):
        """Test sample operations"""
        print("\n🧪 Testing Sample Operations...")
        
        if not self.created_ids['patients'] or not self.created_ids['users']:
            self.log_test("Sample Operations", False, "- Missing required patients or users")
            return

        # Test create sample
        sample_data = {
            "patient_id": self.created_ids['patients'][0],
            "sample_type": "blood",
            "technician_id": self.created_ids['users'][0]
        }
        
        success, response = self.make_request('POST', 'samples', sample_data, 200)
        if success:
            data = response.json()
            sample = data.get('sample', {})
            barcode_image = data.get('barcode_image', '')
            
            sample_id = sample.get('id')
            barcode = sample.get('barcode')
            
            if sample_id and barcode:
                self.created_ids['samples'].append(sample_id)
                has_barcode_image = barcode_image.startswith('data:image/png;base64,')
                self.log_test("Create Sample", True, f"- ID: {sample_id}, Barcode: {barcode}, Has Image: {has_barcode_image}")
            else:
                self.log_test("Create Sample", False, "- Missing sample ID or barcode")
        else:
            self.log_test("Create Sample", False, f"- Status: {response.status_code if response else 'No response'}")

        # Test get all samples
        success, response = self.make_request('GET', 'samples')
        if success:
            samples = response.json()
            if isinstance(samples, list) and len(samples) > 0:
                self.log_test("Get All Samples", True, f"- Found {len(samples)} samples")
            else:
                self.log_test("Get All Samples", False, "- No samples returned")
        else:
            self.log_test("Get All Samples", False, f"- Status: {response.status_code if response else 'No response'}")

        # Test get sample barcode
        if self.created_ids['samples']:
            sample_id = self.created_ids['samples'][0]
            success, response = self.make_request('GET', f'samples/{sample_id}/barcode')
            if success:
                data = response.json()
                barcode = data.get('barcode', '')
                barcode_image = data.get('barcode_image', '')
                has_image = barcode_image.startswith('data:image/png;base64,')
                self.log_test("Get Sample Barcode", True, f"- Barcode: {barcode}, Has Image: {has_image}")
            else:
                self.log_test("Get Sample Barcode", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_test_result_operations(self):
        """Test test result operations"""
        print("\n📋 Testing Test Result Operations...")
        
        if not self.created_ids['samples'] or not self.created_ids['tests']:
            self.log_test("Test Result Operations", False, "- Missing required samples or tests")
            return

        # Test create test result
        test_result_data = {
            "sample_id": self.created_ids['samples'][0],
            "test_id": self.created_ids['tests'][0],
            "value": 14.5,
            "notes": "Normal result within range"
        }
        
        success, response = self.make_request('POST', 'test-results', test_result_data, 200)
        if success:
            result = response.json()
            result_id = result.get('id')
            if result_id:
                self.created_ids['test_results'].append(result_id)
                self.log_test("Create Test Result", True, f"- ID: {result_id}, Value: {result.get('value')}")
            else:
                self.log_test("Create Test Result", False, "- No result ID returned")
        else:
            self.log_test("Create Test Result", False, f"- Status: {response.status_code if response else 'No response'}")

        # Test get test results by sample
        if self.created_ids['samples']:
            sample_id = self.created_ids['samples'][0]
            success, response = self.make_request('GET', f'test-results/sample/{sample_id}')
            if success:
                results = response.json()
                if isinstance(results, list) and len(results) > 0:
                    result = results[0]
                    test_name = result.get('test_name', 'Unknown')
                    value = result.get('value', 0)
                    unit = result.get('test_unit', '')
                    self.log_test("Get Test Results by Sample", True, f"- {test_name}: {value} {unit}")
                else:
                    self.log_test("Get Test Results by Sample", False, "- No results returned")
            else:
                self.log_test("Get Test Results by Sample", False, f"- Status: {response.status_code if response else 'No response'}")

    def test_report_operations(self):
        """Test report operations"""
        print("\n📄 Testing Report Operations...")
        
        if not self.created_ids['samples'] or not self.created_ids['patients']:
            self.log_test("Report Operations", False, "- Missing required samples or patients")
            return

        # Test create report
        report_data = {
            "sample_id": self.created_ids['samples'][0],
            "patient_id": self.created_ids['patients'][0],
            "doctor_name": "Dr. Test Physician"
        }
        
        success, response = self.make_request('POST', 'reports', report_data, 200)
        if success:
            report = response.json()
            report_id = report.get('id')
            if report_id:
                self.created_ids['reports'].append(report_id)
                self.log_test("Create Report", True, f"- ID: {report_id}, Doctor: {report.get('doctor_name')}")
            else:
                self.log_test("Create Report", False, "- No report ID returned")
        else:
            self.log_test("Create Report", False, f"- Status: {response.status_code if response else 'No response'}")

        # Test get all reports
        success, response = self.make_request('GET', 'reports')
        if success:
            reports = response.json()
            if isinstance(reports, list) and len(reports) > 0:
                report = reports[0]
                patient_name = report.get('patient_name', 'Unknown')
                sample_barcode = report.get('sample_barcode', 'Unknown')
                self.log_test("Get All Reports", True, f"- Found {len(reports)} reports, Patient: {patient_name}, Sample: {sample_barcode}")
            else:
                self.log_test("Get All Reports", False, "- No reports returned")
        else:
            self.log_test("Get All Reports", False, f"- Status: {response.status_code if response else 'No response'}")

        # Test PDF generation
        if self.created_ids['reports']:
            report_id = self.created_ids['reports'][0]
            success, response = self.make_request('GET', f'reports/{report_id}/pdf')
            if success:
                data = response.json()
                pdf_base64 = data.get('pdf_base64', '')
                filename = data.get('filename', '')
                has_pdf = pdf_base64.startswith('JVBERi')  # PDF header in base64
                self.log_test("Generate PDF Report", True, f"- Filename: {filename}, Has PDF: {has_pdf}")
            else:
                self.log_test("Generate PDF Report", False, f"- Status: {response.status_code if response else 'No response'}")

        # Test report approval
        if self.created_ids['reports'] and self.created_ids['users']:
            report_id = self.created_ids['reports'][0]
            # Find a pathologist user
            pathologist_id = None
            success, response = self.make_request('GET', 'users/role/pathologist')
            if success:
                pathologists = response.json()
                if pathologists:
                    pathologist_id = pathologists[0]['id']
            
            if pathologist_id:
                approval_data = {
                    "pathologist_id": pathologist_id,
                    "status": "approved"
                }
                success, response = self.make_request('PUT', f'reports/{report_id}/approve', approval_data)
                if success:
                    report = response.json()
                    self.log_test("Approve Report", True, f"- Status: {report.get('status')}")
                else:
                    self.log_test("Approve Report", False, f"- Status: {response.status_code if response else 'No response'}")
            else:
                self.log_test("Approve Report", False, "- No pathologist found")

    def run_all_tests(self):
        """Run all backend API tests"""
        print("🧪 Laboratory Management System - Backend API Tests")
        print("=" * 60)
        
        start_time = time.time()
        
        # Run tests in logical order
        self.test_initialize_system()
        self.test_dashboard_stats()
        self.test_patient_operations()
        self.test_user_operations()
        self.test_test_operations()
        self.test_sample_operations()
        self.test_test_result_operations()
        self.test_report_operations()
        
        end_time = time.time()
        duration = end_time - start_time
        
        # Print summary
        print("\n" + "=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        print(f"Total Tests: {self.tests_run}")
        print(f"Passed: {self.tests_passed}")
        print(f"Failed: {self.tests_run - self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        print(f"Duration: {duration:.2f} seconds")
        
        # Print created resources
        print(f"\n📝 Created Resources:")
        for resource_type, ids in self.created_ids.items():
            if ids:
                print(f"  {resource_type}: {len(ids)} items")
        
        return self.tests_passed == self.tests_run

def main():
    """Main test execution"""
    tester = LabAPITester()
    success = tester.run_all_tests()
    
    if success:
        print("\n🎉 All backend tests passed! System is ready for frontend testing.")
        return 0
    else:
        print(f"\n⚠️  Some tests failed. Please check the backend implementation.")
        return 1

if __name__ == "__main__":
    sys.exit(main())