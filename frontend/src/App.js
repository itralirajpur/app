import React, { useState, useEffect } from "react";
import "./App.css";
import { BrowserRouter, Routes, Route, Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { Toaster, toast } from 'sonner';
import { 
  Users, 
  TestTube, 
  FileText, 
  BarChart3, 
  Plus, 
  Search, 
  QrCode,
  UserPlus,
  FlaskConical,
  ClipboardList,
  CheckCircle,
  Clock,
  Download,
  Eye,
  Edit,
  Trash2,
  Phone,
  Calendar,
  MapPin,
  Mail,
  User,
  Stethoscope,
  Activity
} from "lucide-react";
import { Button } from "./components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./components/ui/card";
import { Input } from "./components/ui/input";
import { Label } from "./components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./components/ui/select";
import { Textarea } from "./components/ui/textarea";
import { Badge } from "./components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "./components/ui/dialog";
import { Alert, AlertDescription } from "./components/ui/alert";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Dashboard Component
const Dashboard = () => {
  const [stats, setStats] = useState({
    total_patients: 0,
    total_samples: 0,
    pending_reports: 0,
    approved_reports: 0,
    recent_samples: []
  });

  useEffect(() => {
    fetchStats();
    initializeData();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API}/dashboard/stats`);
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const initializeData = async () => {
    try {
      await axios.post(`${API}/initialize`);
    } catch (error) {
      console.error('Error initializing data:', error);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'collected': return 'bg-blue-100 text-blue-800';
      case 'tested': return 'bg-yellow-100 text-yellow-800';
      case 'approved': return 'bg-green-100 text-green-800';
      case 'completed': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">Laboratory Dashboard</h1>
        <p className="text-gray-600">Welcome to your laboratory management system</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="flex items-center p-6">
            <Users className="h-8 w-8 text-blue-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Patients</p>
              <p className="text-2xl font-bold text-gray-900">{stats.total_patients}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center p-6">
            <TestTube className="h-8 w-8 text-green-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Samples</p>
              <p className="text-2xl font-bold text-gray-900">{stats.total_samples}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center p-6">
            <Clock className="h-8 w-8 text-yellow-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Pending Reports</p>
              <p className="text-2xl font-bold text-gray-900">{stats.pending_reports}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center p-6">
            <CheckCircle className="h-8 w-8 text-purple-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Approved Reports</p>
              <p className="text-2xl font-bold text-gray-900">{stats.approved_reports}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Samples */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Samples</CardTitle>
          <CardDescription>Latest samples collected in the laboratory</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {stats.recent_samples.map((sample) => (
              <div key={sample.id} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center space-x-4">
                  <QrCode className="h-5 w-5 text-gray-500" />
                  <div>
                    <p className="font-medium">{sample.barcode}</p>
                    <p className="text-sm text-gray-600">{sample.patient_name}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <Badge className={getStatusColor(sample.status)}>
                    {sample.status}
                  </Badge>
                  <p className="text-sm text-gray-500">
                    {new Date(sample.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            ))}
            {stats.recent_samples.length === 0 && (
              <p className="text-center text-gray-500 py-8">No samples found</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

// Patients Component
const Patients = () => {
  const [patients, setPatients] = useState([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    phone_number: '',
    age: '',
    gender: '',
    address: '',
    email: ''
  });

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchPatients = async () => {
    try {
      const response = await axios.get(`${API}/patients`);
      setPatients(response.data);
    } catch (error) {
      console.error('Error fetching patients:', error);
      toast.error('Failed to load patients');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/patients`, {
        ...formData,
        age: parseInt(formData.age)
      });
      toast.success('Patient added successfully');
      setIsDialogOpen(false);
      setFormData({ name: '', phone_number: '', age: '', gender: '', address: '', email: '' });
      fetchPatients();
    } catch (error) {
      console.error('Error creating patient:', error);
      toast.error('Failed to add patient');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Patients</h1>
          <p className="text-gray-600">Manage patient information</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <UserPlus className="h-4 w-4 mr-2" />
              Add Patient
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Add New Patient</DialogTitle>
              <DialogDescription>Enter patient information below</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="age">Age</Label>
                  <Input
                    id="age"
                    type="number"
                    value={formData.age}
                    onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    value={formData.phone_number}
                    onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gender">Gender</Label>
                  <Select value={formData.gender} onValueChange={(value) => setFormData({ ...formData, gender: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select gender" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email (Optional)</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Textarea
                  id="address"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  required
                />
              </div>
              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Add Patient</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Patients Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {patients.map((patient) => (
          <Card key={patient.id} className="hover:shadow-lg transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                    <User className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg text-gray-900">{patient.name}</h3>
                    <p className="text-sm text-gray-600">{patient.age} years, {patient.gender}</p>
                  </div>
                </div>
              </div>
              <div className="mt-4 space-y-2">
                <div className="flex items-center text-sm text-gray-600">
                  <Phone className="h-4 w-4 mr-2" />
                  {patient.phone_number}
                </div>
                {patient.email && (
                  <div className="flex items-center text-sm text-gray-600">
                    <Mail className="h-4 w-4 mr-2" />
                    {patient.email}
                  </div>
                )}
                <div className="flex items-start text-sm text-gray-600">
                  <MapPin className="h-4 w-4 mr-2 mt-0.5" />
                  <span className="break-words">{patient.address}</span>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t">
                <p className="text-xs text-gray-500">
                  Added: {new Date(patient.created_at).toLocaleDateString()}
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {patients.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users className="h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No patients found</h3>
            <p className="text-gray-600 text-center mb-4">Get started by adding your first patient</p>
            <Button onClick={() => setIsDialogOpen(true)}>
              <UserPlus className="h-4 w-4 mr-2" />
              Add Patient
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

// Samples Component
const Samples = () => {
  const [samples, setSamples] = useState([]);
  const [patients, setPatients] = useState([]);
  const [users, setUsers] = useState([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [barcodeDialog, setBarcodeDialog] = useState({ open: false, barcode: '', image: '' });
  const [formData, setFormData] = useState({
    patient_id: '',
    sample_type: '',
    technician_id: ''
  });

  useEffect(() => {
    fetchSamples();
    fetchPatients();
    fetchTechnicians();
  }, []);

  const fetchSamples = async () => {
    try {
      const response = await axios.get(`${API}/samples`);
      setSamples(response.data);
    } catch (error) {
      console.error('Error fetching samples:', error);
    }
  };

  const fetchPatients = async () => {
    try {
      const response = await axios.get(`${API}/patients`);
      setPatients(response.data);
    } catch (error) {
      console.error('Error fetching patients:', error);
    }
  };

  const fetchTechnicians = async () => {
    try {
      const response = await axios.get(`${API}/users/role/technician`);
      setUsers(response.data);
    } catch (error) {
      console.error('Error fetching technicians:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(`${API}/samples`, formData);
      toast.success('Sample created successfully');
      setIsDialogOpen(false);
      setFormData({ patient_id: '', sample_type: '', technician_id: '' });
      fetchSamples();
      
      // Show barcode
      setBarcodeDialog({
        open: true,
        barcode: response.data.sample.barcode,
        image: response.data.barcode_image
      });
    } catch (error) {
      console.error('Error creating sample:', error);
      toast.error('Failed to create sample');
    }
  };

  const showBarcode = async (sampleId) => {
    try {
      const response = await axios.get(`${API}/samples/${sampleId}/barcode`);
      setBarcodeDialog({
        open: true,
        barcode: response.data.barcode,
        image: response.data.barcode_image
      });
    } catch (error) {
      console.error('Error fetching barcode:', error);
      toast.error('Failed to load barcode');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'collected': return 'bg-blue-100 text-blue-800';
      case 'tested': return 'bg-yellow-100 text-yellow-800';
      case 'approved': return 'bg-green-100 text-green-800';
      case 'completed': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Samples</h1>
          <p className="text-gray-600">Manage laboratory samples</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <TestTube className="h-4 w-4 mr-2" />
              New Sample
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Sample</DialogTitle>
              <DialogDescription>Register a new sample for testing</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="patient">Patient</Label>
                <Select value={formData.patient_id} onValueChange={(value) => setFormData({ ...formData, patient_id: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select patient" />
                  </SelectTrigger>
                  <SelectContent>
                    {patients.map((patient) => (
                      <SelectItem key={patient.id} value={patient.id}>
                        {patient.name} - {patient.phone_number}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="sample_type">Sample Type</Label>
                <Select value={formData.sample_type} onValueChange={(value) => setFormData({ ...formData, sample_type: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select sample type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="blood">Blood</SelectItem>
                    <SelectItem value="urine">Urine</SelectItem>
                    <SelectItem value="stool">Stool</SelectItem>
                    <SelectItem value="saliva">Saliva</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="technician">Technician</Label>
                <Select value={formData.technician_id} onValueChange={(value) => setFormData({ ...formData, technician_id: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select technician" />
                  </SelectTrigger>
                  <SelectContent>
                    {users.map((user) => (
                      <SelectItem key={user.id} value={user.id}>
                        {user.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Create Sample</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Samples Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {samples.map((sample) => {
          const patient = patients.find(p => p.id === sample.patient_id);
          const technician = users.find(u => u.id === sample.technician_id);
          
          return (
            <Card key={sample.id} className="hover:shadow-lg transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                      <TestTube className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{sample.barcode}</h3>
                      <p className="text-sm text-gray-600">{sample.sample_type}</p>
                    </div>
                  </div>
                  <Badge className={getStatusColor(sample.status)}>
                    {sample.status}
                  </Badge>
                </div>
                
                <div className="space-y-2 mb-4">
                  <div className="flex items-center text-sm text-gray-600">
                    <User className="h-4 w-4 mr-2" />
                    {patient?.name || 'Unknown Patient'}
                  </div>
                  <div className="flex items-center text-sm text-gray-600">
                    <Stethoscope className="h-4 w-4 mr-2" />
                    {technician?.name || 'Unknown Technician'}
                  </div>
                  <div className="flex items-center text-sm text-gray-600">
                    <Calendar className="h-4 w-4 mr-2" />
                    {new Date(sample.collection_date).toLocaleDateString()}
                  </div>
                </div>
                
                <div className="flex space-x-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => showBarcode(sample.id)}
                    className="flex-1"
                  >
                    <QrCode className="h-4 w-4 mr-1" />
                    View Barcode
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Barcode Dialog */}
      <Dialog open={barcodeDialog.open} onOpenChange={(open) => setBarcodeDialog({ ...barcodeDialog, open })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Sample Barcode</DialogTitle>
            <DialogDescription>Barcode: {barcodeDialog.barcode}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center space-y-4">
            {barcodeDialog.image && (
              <img 
                src={barcodeDialog.image} 
                alt="Barcode" 
                className="max-w-full h-auto border rounded"
              />
            )}
            <p className="text-lg font-mono">{barcodeDialog.barcode}</p>
          </div>
        </DialogContent>
      </Dialog>

      {samples.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <TestTube className="h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No samples found</h3>
            <p className="text-gray-600 text-center mb-4">Create your first sample to get started</p>
            <Button onClick={() => setIsDialogOpen(true)}>
              <TestTube className="h-4 w-4 mr-2" />
              New Sample
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

// Test Results Component
const TestResults = () => {
  const [samples, setSamples] = useState([]);
  const [tests, setTests] = useState([]);
  const [selectedSample, setSelectedSample] = useState('');
  const [testResults, setTestResults] = useState([]);
  const [newResult, setNewResult] = useState({ test_id: '', value: '', notes: '' });

  useEffect(() => {
    fetchSamples();
    fetchTests();
  }, []);

  useEffect(() => {
    if (selectedSample) {
      fetchTestResults(selectedSample);
    }
  }, [selectedSample]);

  const fetchSamples = async () => {
    try {
      const response = await axios.get(`${API}/samples`);
      setSamples(response.data);
    } catch (error) {
      console.error('Error fetching samples:', error);
    }
  };

  const fetchTests = async () => {
    try {
      const response = await axios.get(`${API}/tests`);
      setTests(response.data);
    } catch (error) {
      console.error('Error fetching tests:', error);
    }
  };

  const fetchTestResults = async (sampleId) => {
    try {
      const response = await axios.get(`${API}/test-results/sample/${sampleId}`);
      setTestResults(response.data);
    } catch (error) {
      console.error('Error fetching test results:', error);
    }
  };

  const handleAddResult = async (e) => {
    e.preventDefault();
    if (!selectedSample || !newResult.test_id || !newResult.value) {
      toast.error('Please fill all required fields');
      return;
    }

    try {
      await axios.post(`${API}/test-results`, {
        sample_id: selectedSample,
        test_id: newResult.test_id,
        value: parseFloat(newResult.value),
        notes: newResult.notes
      });
      toast.success('Test result added successfully');
      setNewResult({ test_id: '', value: '', notes: '' });
      fetchTestResults(selectedSample);
    } catch (error) {
      console.error('Error adding test result:', error);
      toast.error('Failed to add test result');
    }
  };

  const getResultStatus = (value, min, max) => {
    if (value >= min && value <= max) {
      return { status: 'Normal', color: 'text-green-600' };
    } else {
      return { status: 'Abnormal', color: 'text-red-600' };
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">Test Results</h1>
        <p className="text-gray-600">Manage and enter test results</p>
      </div>

      {/* Sample Selection */}
      <Card>
        <CardHeader>
          <CardTitle>Select Sample</CardTitle>
          <CardDescription>Choose a sample to view or add test results</CardDescription>
        </CardHeader>
        <CardContent>
          <Select value={selectedSample} onValueChange={setSelectedSample}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select a sample" />
            </SelectTrigger>
            <SelectContent>
              {samples.map((sample) => (
                <SelectItem key={sample.id} value={sample.id}>
                  {sample.barcode} - {sample.sample_type} ({new Date(sample.collection_date).toLocaleDateString()})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {selectedSample && (
        <>
          {/* Add New Result */}
          <Card>
            <CardHeader>
              <CardTitle>Add Test Result</CardTitle>
              <CardDescription>Enter new test result for selected sample</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddResult} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="test">Test</Label>
                    <Select value={newResult.test_id} onValueChange={(value) => setNewResult({ ...newResult, test_id: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select test" />
                      </SelectTrigger>
                      <SelectContent>
                        {tests.map((test) => (
                          <SelectItem key={test.id} value={test.id}>
                            {test.name} ({test.unit})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="value">Result Value</Label>
                    <Input
                      id="value"
                      type="number"
                      step="0.01"
                      value={newResult.value}
                      onChange={(e) => setNewResult({ ...newResult, value: e.target.value })}
                      placeholder="Enter result value"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="notes">Notes (Optional)</Label>
                    <Input
                      id="notes"
                      value={newResult.notes}
                      onChange={(e) => setNewResult({ ...newResult, notes: e.target.value })}
                      placeholder="Additional notes"
                    />
                  </div>
                </div>
                <Button type="submit">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Result
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Existing Results */}
          <Card>
            <CardHeader>
              <CardTitle>Test Results</CardTitle>
              <CardDescription>All test results for selected sample</CardDescription>
            </CardHeader>
            <CardContent>
              {testResults.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-2">Test Name</th>
                        <th className="text-left py-2">Result</th>
                        <th className="text-left py-2">Unit</th>
                        <th className="text-left py-2">Reference Range</th>
                        <th className="text-left py-2">Status</th>
                        <th className="text-left py-2">Notes</th>
                        <th className="text-left py-2">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {testResults.map((result) => {
                        const resultStatus = getResultStatus(result.value, result.reference_range_min, result.reference_range_max);
                        return (
                          <tr key={result.id} className="border-b">
                            <td className="py-3 font-medium">{result.test_name}</td>
                            <td className="py-3">{result.value}</td>
                            <td className="py-3">{result.test_unit}</td>
                            <td className="py-3">{result.reference_range_min} - {result.reference_range_max}</td>
                            <td className={`py-3 font-medium ${resultStatus.color}`}>
                              {resultStatus.status}
                            </td>
                            <td className="py-3">{result.notes || '-'}</td>
                            <td className="py-3 text-sm text-gray-600">
                              {new Date(result.created_at).toLocaleDateString()}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-8">
                  <FlaskConical className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No test results found</h3>
                  <p className="text-gray-600">Add the first test result for this sample</p>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};

// Reports Component
const Reports = () => {
  const [reports, setReports] = useState([]);
  const [samples, setSamples] = useState([]);
  const [patients, setPatients] = useState([]);
  const [pathologists, setPathologists] = useState([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    sample_id: '',
    patient_id: '',
    doctor_name: ''
  });

  useEffect(() => {
    fetchReports();
    fetchSamples();
    fetchPatients();
    fetchPathologists();
  }, []);

  const fetchReports = async () => {
    try {
      const response = await axios.get(`${API}/reports`);
      setReports(response.data);
    } catch (error) {
      console.error('Error fetching reports:', error);
    }
  };

  const fetchSamples = async () => {
    try {
      const response = await axios.get(`${API}/samples`);
      setSamples(response.data.filter(sample => sample.status === 'tested'));
    } catch (error) {
      console.error('Error fetching samples:', error);
    }
  };

  const fetchPatients = async () => {
    try {
      const response = await axios.get(`${API}/patients`);
      setPatients(response.data);
    } catch (error) {
      console.error('Error fetching patients:', error);
    }
  };

  const fetchPathologists = async () => {
    try {
      const response = await axios.get(`${API}/users/role/pathologist`);
      setPathologists(response.data);
    } catch (error) {
      console.error('Error fetching pathologists:', error);
    }  
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/reports`, formData);
      toast.success('Report created successfully');
      setIsDialogOpen(false);
      setFormData({ sample_id: '', patient_id: '', doctor_name: '' });
      fetchReports();
    } catch (error) {
      console.error('Error creating report:', error);
      toast.error('Failed to create report');
    }
  };

  const handleApprove = async (reportId, pathologistId) => {
    try {
      await axios.put(`${API}/reports/${reportId}/approve`, {
        pathologist_id: pathologistId,
        status: 'approved'
      });
      toast.success('Report approved successfully');
      fetchReports();
    } catch (error) {
      console.error('Error approving report:', error);
      toast.error('Failed to approve report');
    }
  };

  const downloadPDF = async (reportId, patientName) => {
    try {
      const response = await axios.get(`${API}/reports/${reportId}/pdf`);
      const { pdf_base64, filename } = response.data;
      
      const byteCharacters = atob(pdf_base64);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: 'application/pdf' });
      
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast.success('PDF downloaded successfully');
    } catch (error) {
      console.error('Error downloading PDF:', error);
      toast.error('Failed to download PDF');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'approved': return 'bg-green-100 text-green-800';
      case 'completed': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Reports</h1>
          <p className="text-gray-600">Manage test reports and approvals</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <FileText className="h-4 w-4 mr-2" />
              Create Report
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>  
              <DialogTitle>Create New Report</DialogTitle>
              <DialogDescription>Generate a report for tested samples</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="sample">Sample</Label>
                <Select value={formData.sample_id} onValueChange={(value) => setFormData({ ...formData, sample_id: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select tested sample" />
                  </SelectTrigger>
                  <SelectContent>
                    {samples.map((sample) => (
                      <SelectItem key={sample.id} value={sample.id}>
                        {sample.barcode} - {sample.sample_type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="patient">Patient</Label>
                <Select value={formData.patient_id} onValueChange={(value) => setFormData({ ...formData, patient_id: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select patient" />
                  </SelectTrigger>
                  <SelectContent>
                    {patients.map((patient) => (
                      <SelectItem key={patient.id} value={patient.id}>
                        {patient.name} - {patient.phone_number}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="doctor">Doctor Name</Label>
                <Input
                  id="doctor"
                  value={formData.doctor_name}
                  onChange={(e) => setFormData({ ...formData, doctor_name: e.target.value })}
                  placeholder="Enter referring doctor name"
                  required
                />
              </div>
              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Create Report</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Reports Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {reports.map((report) => (
          <Card key={report.id} className="hover:shadow-lg transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-lg text-gray-900">{report.patient_name}</h3>
                  <p className="text-sm text-gray-600">Sample: {report.sample_barcode}</p>
                  <p className="text-sm text-gray-600">Doctor: {report.doctor_name}</p>
                </div>
                <Badge className={getStatusColor(report.status)}>
                  {report.status}
                </Badge>
              </div>
              
              <div className="space-y-2 mb-4">
                <div className="flex items-center text-sm text-gray-600">
                  <Phone className="h-4 w-4 mr-2" />
                  {report.patient_phone}
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <Calendar className="h-4 w-4 mr-2" />
                  {new Date(report.report_date).toLocaleDateString()}
                </div>
              </div>
              
              <div className="flex space-x-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => downloadPDF(report.id, report.patient_name)}
                  className="flex-1"
                >
                  <Download className="h-4 w-4 mr-1" />
                  Download PDF
                </Button>
                {report.status === 'pending' && pathologists.length > 0 && (
                  <Button 
                    size="sm" 
                    onClick={() => handleApprove(report.id, pathologists[0].id)}
                    className="flex-1"
                  >
                    <CheckCircle className="h-4 w-4 mr-1" />
                    Approve
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {reports.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FileText className="h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No reports found</h3>
            <p className="text-gray-600 text-center mb-4">Create your first report from tested samples</p>
            <Button onClick={() => setIsDialogOpen(true)}>
              <FileText className="h-4 w-4 mr-2" />
              Create Report
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

// Main App Component
const App = () => {
  return (
    <div className="App min-h-screen bg-gray-50">
      <BrowserRouter>
        <div className="flex">
          {/* Sidebar */}
          <div className="w-64 bg-white shadow-lg min-h-screen">
            <div className="p-6">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                  <Activity className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-gray-900">PathLab</h1>
                  <p className="text-sm text-gray-600">Portal</p>
                </div>
              </div>
            </div>
            
            <nav className="mt-6">
              <div className="px-3">
                <Link
                  to="/"
                  className="flex items-center px-3 py-2 text-gray-700 hover:bg-gray-100 rounded-lg mb-1 transition-colors"
                >
                  <BarChart3 className="h-5 w-5 mr-3" />
                  Dashboard
                </Link>
                <Link
                  to="/patients"
                  className="flex items-center px-3 py-2 text-gray-700 hover:bg-gray-100 rounded-lg mb-1 transition-colors"
                >
                  <Users className="h-5 w-5 mr-3" />
                  Patients
                </Link>
                <Link
                  to="/samples"
                  className="flex items-center px-3 py-2 text-gray-700 hover:bg-gray-100 rounded-lg mb-1 transition-colors"
                >
                  <TestTube className="h-5 w-5 mr-3" />
                  Samples
                </Link>
                <Link
                  to="/test-results"
                  className="flex items-center px-3 py-2 text-gray-700 hover:bg-gray-100 rounded-lg mb-1 transition-colors"
                >
                  <ClipboardList className="h-5 w-5 mr-3" />
                  Test Results
                </Link>
                <Link
                  to="/reports"
                  className="flex items-center px-3 py-2 text-gray-700 hover:bg-gray-100 rounded-lg mb-1 transition-colors"
                >
                  <FileText className="h-5 w-5 mr-3" />
                  Reports
                </Link>
              </div>
            </nav>
          </div>

          {/* Main Content */}
          <div className="flex-1 p-8">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/patients" element={<Patients />} />
              <Route path="/samples" element={<Samples />} />
              <Route path="/test-results" element={<TestResults />} />
              <Route path="/reports" element={<Reports />} />
            </Routes>
          </div>
        </div>
      </BrowserRouter>
      <Toaster position="top-right" />
    </div>
  );
};

export default App;