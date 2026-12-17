import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  StatusBar,
  Alert,
  ActivityIndicator,
  Modal,
  Image,
  Platform,
  KeyboardAvoidingView,
  Dimensions,
  TouchableWithoutFeedback,
  Keyboard
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';

const { width } = Dimensions.get('window');
const BACKEND_URL = Platform.OS === 'web' ? 'http://localhost:5000' : 'http://192.168.18.37:5000';

export default function App() {
  const [appRole, setAppRole] = useState('patient'); // 'patient' | 'doctor'
  const [authTab, setAuthTab] = useState('signup'); // Default to Signup for new users
  const [currentUser, setCurrentUser] = useState(null); // No hardcoded user

  // Form States for Registration
  const [regName, setRegName] = useState('');
  const [regContact, setRegContact] = useState('');
  const [regId, setRegId] = useState('');
  const [regPass, setRegPass] = useState('');

  // Form States for Login
  const [loginId, setLoginId] = useState('');
  const [loginPass, setLoginPass] = useState('');

  // Patient Sub-tabs
  const [patientTab, setPatientTab] = useState('appointments');
  const [doctorTab, setDoctorTab] = useState('patients');

  // Interactive Record Viewer Modal
  const [viewingRecord, setViewingRecord] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState('');

  // Patient Data (Filtered to current logged in user)
  const [appointments, setAppointments] = useState([]);
  const [reports, setReports] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [followups, setFollowups] = useState([]);
  const [queries, setQueries] = useState([]);

  // Form Inputs
  const [bookingDept, setBookingDept] = useState('Radiation Oncology Unit-1');
  const [bookingDate, setBookingDate] = useState('2026-11-05');
  const [reportTitle, setReportTitle] = useState('');
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [patientQueryInput, setPatientQueryInput] = useState('');

  // Doctor Form Inputs
  const [docTargetCR, setDocTargetCR] = useState('');
  const [docMedicines, setDocMedicines] = useState('');
  const [docAdvice, setDocAdvice] = useState('');
  const [docFollowupDate, setDocFollowupDate] = useState('2026-11-15');
  const [docFollowupNote, setDocFollowupNote] = useState('');
  const [allQueries, setAllQueries] = useState([]);
  const [activeReplyId, setActiveReplyId] = useState(null);
  const [replyText, setReplyText] = useState('');

  // Load active user data from backend
  const loadUserData = async (crId) => {
    try {
      const [appts, reps, rxs, fws, qrs] = await Promise.all([
        fetch(`${BACKEND_URL}/api/appointments?regId=${crId}`).then(r => r.json()),
        fetch(`${BACKEND_URL}/api/reports?regId=${crId}`).then(r => r.json()),
        fetch(`${BACKEND_URL}/api/prescriptions?regId=${crId}`).then(r => r.json()),
        fetch(`${BACKEND_URL}/api/followups?regId=${crId}`).then(r => r.json()),
        fetch(`${BACKEND_URL}/api/queries?regId=${crId}`).then(r => r.json())
      ]);
      setAppointments(Array.isArray(appts) ? appts : []);
      setReports(Array.isArray(reps) ? reps : []);
      setPrescriptions(Array.isArray(rxs) ? rxs : []);
      setFollowups(Array.isArray(fws) ? fws : []);
      setQueries(Array.isArray(qrs) ? qrs : []);
    } catch (e) {
      console.log('Error loading patient data:', e.message);
    }
  };

  // Load all doctor panel queries
  const loadDoctorData = async () => {
    try {
      const qrs = await fetch(`${BACKEND_URL}/api/queries`).then(r => r.json());
      setAllQueries(Array.isArray(qrs) ? qrs : []);
    } catch (e) {
      console.log('Error loading doctor queries:', e.message);
    }
  };

  useEffect(() => {
    if (currentUser?.kgmuRegId) {
      loadUserData(currentUser.kgmuRegId);
    }
  }, [currentUser]);

  useEffect(() => {
    if (appRole === 'doctor') {
      loadDoctorData();
    }
  }, [appRole]);

  // 1. REGISTER NEW USER
  const handleRegister = async () => {
    if (!regName.trim() || !regContact.trim() || !regId.trim() || !regPass.trim()) {
      Alert.alert('Required Fields', 'Please fill name, phone, CR number, and password.');
      return;
    }
    if (regPass.length < 4) {
      Alert.alert('Weak Password', 'Password must be at least 4 characters.');
      return;
    }

    setIsLoading(true);
    setLoadingMsg('Creating personal patient account...');
    try {
      const res = await fetch(`${BACKEND_URL}/api/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: regName.trim(),
          contact: regContact.trim(),
          kgmuRegId: regId.trim(),
          password: regPass
        })
      });
      const data = await res.json();
      setIsLoading(false);

      if (res.ok) {
        Alert.alert('Account Created!', `Welcome ${data.user.name}. Please Sign In with your password.`);
        setLoginId(data.user.contact);
        setAuthTab('login');
      } else {
        Alert.alert('Registration Failed', data.error || 'User already exists.');
      }
    } catch (e) {
      setIsLoading(false);
      Alert.alert('Connection Error', 'Cannot reach backend server.');
    }
  };

  // 2. LOGIN USER WITH PASSWORD
  const handleLogin = async () => {
    if (!loginId.trim() || !loginPass.trim()) {
      Alert.alert('Required', 'Enter Phone/CR ID and Password.');
      return;
    }

    setIsLoading(true);
    setLoadingMsg('Authenticating account...');
    try {
      const res = await fetch(`${BACKEND_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userIdOrPhone: loginId.trim(), password: loginPass })
      });
      const data = await res.json();
      setIsLoading(false);

      if (res.ok) {
        setCurrentUser(data.user);
        Alert.alert('Welcome', `Signed in as ${data.user.name} (CR: ${data.user.kgmuRegId})`);
      } else {
        Alert.alert('Login Failed', data.error || 'Incorrect ID or Password.');
      }
    } catch (e) {
      setIsLoading(false);
      Alert.alert('Error', 'Server unreachable. Verify port 5000.');
    }
  };

  // 3. LOGOUT USER
  const handleLogout = () => {
    setCurrentUser(null);
    setAppointments([]);
    setReports([]);
    setPrescriptions([]);
    setFollowups([]);
    setQueries([]);
    setLoginPass('');
    setAuthTab('login');
  };

  // Photo Selector for Reports
  const handlePickPhoto = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Permission Needed', 'Allow gallery access to select photo.');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        quality: 0.6,
        base64: true
      });
      if (!res.canceled && res.assets && res.assets.length > 0) {
        setSelectedPhoto(`data:image/jpeg;base64,${res.assets[0].base64}`);
      }
    } catch (e) {
      Alert.alert('Picker Error', e.message);
    }
  };

  // 4. UPLOAD REPORT (Saved against current user's CR ID)
  const handleUploadReport = async () => {
    if (!reportTitle.trim()) {
      Alert.alert('Required', 'Enter report or test name.');
      return;
    }

    setIsLoading(true);
    setLoadingMsg('Saving report to your personal CR ID...');
    try {
      const res = await fetch(`${BACKEND_URL}/api/reports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          regId: currentUser.kgmuRegId,
          title: reportTitle.trim(),
          imageBase64: selectedPhoto,
          facility: 'KGMU Oncology Diagnostic Unit'
        })
      });
      const data = await res.json();
      setIsLoading(false);

      if (res.ok) {
        setReports([data.report, ...reports]);
        setReportTitle('');
        setSelectedPhoto(null);
        Alert.alert('Report Saved', `Linked permanently to CR: ${currentUser.kgmuRegId}`);
      }
    } catch (e) {
      setIsLoading(false);
      Alert.alert('Upload Error', e.message);
    }
  };

  // 5. BOOK APPOINTMENT
  const handleBookAppointment = async () => {
    setIsLoading(true);
    setLoadingMsg('Booking appointment...');
    try {
      const res = await fetch(`${BACKEND_URL}/api/appointments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dept: bookingDept,
          date: bookingDate,
          regId: currentUser.kgmuRegId,
          patientName: currentUser.name
        })
      });
      const data = await res.json();
      setIsLoading(false);

      if (res.ok) {
        setAppointments([data.appointment, ...appointments]);
        Alert.alert('Slot Confirmed', `${bookingDept} booked for ${bookingDate}.`);
      }
    } catch (e) {
      setIsLoading(false);
      Alert.alert('Booking Error', e.message);
    }
  };

  // 6. PATIENT ASKS DOCTOR
  const handleSendQuery = async () => {
    if (!patientQueryInput.trim()) return;
    try {
      const res = await fetch(`${BACKEND_URL}/api/queries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ regId: currentUser.kgmuRegId, text: patientQueryInput.trim() })
      });
      const data = await res.json();
      if (res.ok) {
        setQueries([data.query, ...queries]);
        setPatientQueryInput('');
        Alert.alert('Query Dispatched', 'Your query has been forwarded to attending physician.');
      }
    } catch (e) {
      Alert.alert('Network Error', e.message);
    }
  };

  // 7. DOCTOR: WRITE PRESCRIPTION
  const handleDoctorSubmitRx = async () => {
    if (!docTargetCR.trim() || !docMedicines.trim()) {
      Alert.alert('Required', 'Please enter Patient CR ID and Medicines schedule.');
      return;
    }
    try {
      const res = await fetch(`${BACKEND_URL}/api/prescriptions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          regId: docTargetCR.trim(),
          medicines: docMedicines.trim(),
          notes: docAdvice.trim()
        })
      });
      if (res.ok) {
        setDocMedicines('');
        setDocAdvice('');
        Alert.alert('Prescription Published', `Rx delivered to Patient CR: ${docTargetCR.trim()}`);
      }
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  };

  // 8. DOCTOR: SET FOLLOW-UP
  const handleDoctorSubmitFollowup = async () => {
    if (!docTargetCR.trim()) {
      Alert.alert('Required', 'Enter Patient CR ID.');
      return;
    }
    try {
      const res = await fetch(`${BACKEND_URL}/api/followups`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          regId: docTargetCR.trim(),
          nextDate: docFollowupDate,
          purpose: docFollowupNote.trim() || 'Routine Oncology Follow-up Review'
        })
      });
      if (res.ok) {
        setDocFollowupNote('');
        Alert.alert('Follow-up Scheduled', `Reminder sent to Patient CR: ${docTargetCR.trim()}`);
      }
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  };

  // 9. DOCTOR: REPLY TO QUERY
  const handleDoctorReply = async (queryId) => {
    if (!replyText.trim()) return;
    try {
      const res = await fetch(`${BACKEND_URL}/api/queries/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ queryId, reply: replyText.trim() })
      });
      if (res.ok) {
        setAllQueries(allQueries.map(q => q.id === queryId ? { ...q, reply: replyText.trim() } : q));
        setReplyText('');
        setActiveReplyId(null);
        Alert.alert('Sent', 'Advice dispatched to patient app.');
      }
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  };

  return (
    <SafeAreaView style={styles.safeContainer}>
      <StatusBar barStyle="light-content" backgroundColor="#083b82" />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={{ flex: 1 }}>

            {/* FULLSCREEN POPUP VIEWER */}
            <Modal visible={!!viewingRecord} transparent animationType="slide">
              <View style={styles.viewerBackdrop}>
                <View style={styles.viewerCard}>
                  <View style={styles.viewerHeader}>
                    <View style={{ flex: 1, paddingRight: 6 }}>
                      <Text style={styles.viewerTitle} numberOfLines={1}>{viewingRecord?.title}</Text>
                      <Text style={styles.viewerSub}>CR: {viewingRecord?.regId} • Date: {viewingRecord?.date}</Text>
                    </View>
                    <TouchableOpacity onPress={() => setViewingRecord(null)}>
                      <Ionicons name="close-circle" size={28} color="#dc3545" />
                    </TouchableOpacity>
                  </View>

                  <ScrollView contentContainerStyle={{ paddingVertical: 12 }}>
                    {viewingRecord?.facility && (
                      <View style={styles.infoBadge}>
                        <Text style={styles.infoBadgeLabel}>Facility / Dept:</Text>
                        <Text style={styles.infoBadgeVal}>{viewingRecord.facility}</Text>
                      </View>
                    )}
                    {viewingRecord?.imageUrl && (
                      <View style={{ alignItems: 'center' }}>
                        <Image
                          source={{ uri: viewingRecord.imageUrl }}
                          style={styles.fullViewerImg}
                          resizeMode="contain"
                        />
                      </View>
                    )}
                  </ScrollView>

                  <TouchableOpacity style={styles.btnPrimary} onPress={() => setViewingRecord(null)}>
                    <Text style={styles.btnPrimaryText}>Close Document</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Modal>

            {/* LOADING SPINNER */}
            <Modal transparent visible={isLoading} animationType="fade">
              <View style={styles.viewerBackdrop}>
                <View style={styles.loadingBox}>
                  <ActivityIndicator size="large" color="#0b5ed7" />
                  <Text style={styles.loadingTxt}>{loadingMsg}</Text>
                </View>
              </View>
            </Modal>

            {/* TOP HEADER WITH ROLE TOGGLE */}
            <View style={styles.headerBar}>
              <View>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Ionicons name="medical" size={20} color="#ffc107" style={{ marginRight: 6 }} />
                  <Text style={styles.headerTitle}>KGMU Oncology</Text>
                </View>
                <Text style={styles.headerSub}>Dynamic Account System</Text>
              </View>

              <View style={styles.roleToggleGroup}>
                <TouchableOpacity
                  style={[styles.roleBtn, appRole === 'patient' && styles.roleBtnActive]}
                  onPress={() => setAppRole('patient')}
                >
                  <Ionicons name="person" size={12} color={appRole === 'patient' ? '#083b82' : '#fff'} />
                  <Text style={[styles.roleBtnText, appRole === 'patient' && styles.roleBtnTextActive]}>Patient</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.roleBtn, appRole === 'doctor' && styles.roleBtnActive]}
                  onPress={() => setAppRole('doctor')}
                >
                  <Ionicons name="medkit" size={12} color={appRole === 'doctor' ? '#083b82' : '#fff'} />
                  <Text style={[styles.roleBtnText, appRole === 'doctor' && styles.roleBtnTextActive]}>Doctor</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* ========================================================= */}
            {/* 1. PATIENT APP */}
            {/* ========================================================= */}
            {appRole === 'patient' && (
              <View style={{ flex: 1 }}>
                {!currentUser ? (
                  /* AUTH: REGISTER / SIGN IN CONTAINER */
                  <ScrollView contentContainerStyle={styles.scrollBody} keyboardShouldPersistTaps="handled">
                    <View style={styles.card}>
                      <View style={styles.pillContainer}>
                        <TouchableOpacity
                          style={[styles.pillBtn, authTab === 'signup' && styles.pillActive]}
                          onPress={() => setAuthTab('signup')}
                        >
                          <Text style={[styles.pillText, authTab === 'signup' && styles.pillTextActive]}>New Account</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.pillBtn, authTab === 'login' && styles.pillActive]}
                          onPress={() => setAuthTab('login')}
                        >
                          <Text style={[styles.pillText, authTab === 'login' && styles.pillTextActive]}>Sign In</Text>
                        </TouchableOpacity>
                      </View>

                      {authTab === 'signup' ? (
                        <View>
                          <Text style={styles.cardHeading}>Register New Patient Account</Text>
                          <Text style={styles.helperTxt}>Create your unique account with your own password and CR ID.</Text>

                          <Text style={styles.fieldLabel}>Full Patient Name</Text>
                          <TextInput
                            style={styles.inputBox}
                            placeholder="Enter patient full name"
                            value={regName}
                            onChangeText={setRegName}
                          />

                          <Text style={styles.fieldLabel}>Phone Number</Text>
                          <TextInput
                            style={styles.inputBox}
                            placeholder="10-digit mobile number"
                            keyboardType="phone-pad"
                            value={regContact}
                            onChangeText={setRegContact}
                          />

                          <Text style={styles.fieldLabel}>KGMU Registration ID (CR No.)</Text>
                          <TextInput
                            style={styles.inputBox}
                            placeholder="e.g. CR-2026-9901"
                            autoCapitalize="characters"
                            value={regId}
                            onChangeText={setRegId}
                          />

                          <Text style={styles.fieldLabel}>Create Password</Text>
                          <TextInput
                            style={styles.inputBox}
                            placeholder="Choose your password"
                            secureTextEntry
                            value={regPass}
                            onChangeText={setRegPass}
                          />

                          <TouchableOpacity style={styles.btnSuccess} onPress={handleRegister}>
                            <Text style={styles.btnPrimaryText}>Create Personal Account</Text>
                          </TouchableOpacity>
                        </View>
                      ) : (
                        <View>
                          <Text style={styles.cardHeading}>Patient Sign In</Text>
                          <Text style={styles.helperTxt}>Sign in using your Phone Number or CR ID with your Password.</Text>

                          <Text style={styles.fieldLabel}>Phone Number or CR Number</Text>
                          <TextInput
                            style={styles.inputBox}
                            placeholder="Enter your registered Phone / CR"
                            value={loginId}
                            onChangeText={setLoginId}
                            autoCapitalize="none"
                          />

                          <Text style={styles.fieldLabel}>Password</Text>
                          <TextInput
                            style={styles.inputBox}
                            placeholder="Enter your password"
                            secureTextEntry
                            value={loginPass}
                            onChangeText={setLoginPass}
                          />

                          <TouchableOpacity style={styles.btnPrimary} onPress={handleLogin}>
                            <Text style={styles.btnPrimaryText}>Sign In to Dashboard</Text>
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  </ScrollView>
                ) : (
                  /* LOGGED-IN PATIENT DASHBOARD */
                  <View style={{ flex: 1 }}>
                    {/* Logged in Patient Banner */}
                    <View style={styles.profileBadgeCard}>
                      <Ionicons name="person-circle" size={38} color="#0b5ed7" style={{ marginRight: 8 }} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.profileName}>{currentUser.name}</Text>
                        <Text style={styles.profileMeta}>CR ID: {currentUser.kgmuRegId} • Contact: {currentUser.contact}</Text>
                      </View>
                      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
                        <Ionicons name="power" size={14} color="#dc3545" />
                        <Text style={styles.logoutText}>Logout</Text>
                      </TouchableOpacity>
                    </View>

                    {/* Patient Tabs Strip */}
                    <View style={styles.navBarStrip}>
                      <TouchableOpacity
                        style={[styles.navItem, patientTab === 'appointments' && styles.navItemActive]}
                        onPress={() => setPatientTab('appointments')}
                      >
                        <Ionicons name="calendar" size={14} color={patientTab === 'appointments' ? '#0b5ed7' : '#666'} />
                        <Text style={[styles.navText, patientTab === 'appointments' && styles.navTextActive]}>Appts</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.navItem, patientTab === 'reports' && styles.navItemActive]}
                        onPress={() => setPatientTab('reports')}
                      >
                        <Ionicons name="document-text" size={14} color={patientTab === 'reports' ? '#0b5ed7' : '#666'} />
                        <Text style={[styles.navText, patientTab === 'reports' && styles.navTextActive]}>Reports</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.navItem, patientTab === 'rx' && styles.navItemActive]}
                        onPress={() => setPatientTab('rx')}
                      >
                        <Ionicons name="medkit" size={14} color={patientTab === 'rx' ? '#0b5ed7' : '#666'} />
                        <Text style={[styles.navText, patientTab === 'rx' && styles.navTextActive]}>Rx</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.navItem, patientTab === 'followup' && styles.navItemActive]}
                        onPress={() => setPatientTab('followup')}
                      >
                        <Ionicons name="notifications" size={14} color={patientTab === 'followup' ? '#0b5ed7' : '#666'} />
                        <Text style={[styles.navText, patientTab === 'followup' && styles.navTextActive]}>Follow-up</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.navItem, patientTab === 'query' && styles.navItemActive]}
                        onPress={() => setPatientTab('query')}
                      >
                        <Ionicons name="chatbubbles" size={14} color={patientTab === 'query' ? '#0b5ed7' : '#666'} />
                        <Text style={[styles.navText, patientTab === 'query' && styles.navTextActive]}>Doctor Chat</Text>
                      </TouchableOpacity>
                    </View>

                    <ScrollView contentContainerStyle={styles.scrollBody} keyboardShouldPersistTaps="handled">
                      {/* APPOINTMENTS */}
                      {patientTab === 'appointments' && (
                        <View>
                          <View style={styles.card}>
                            <Text style={styles.cardHeading}>Book New Appointment</Text>
                            <Text style={styles.fieldLabel}>Consultation Unit</Text>
                            {['Radiation Oncology Unit-1', 'Surgical Oncology Unit-2', 'Medical Oncology'].map((d) => (
                              <TouchableOpacity
                                key={d}
                                style={[styles.deptChip, bookingDept === d && styles.deptChipActive]}
                                onPress={() => setBookingDept(d)}
                              >
                                <Text style={[styles.deptChipText, bookingDept === d && styles.deptChipTextActive]}>{d}</Text>
                              </TouchableOpacity>
                            ))}
                            <Text style={styles.fieldLabel}>Preferred Date (YYYY-MM-DD)</Text>
                            <TextInput
                              style={styles.inputBox}
                              value={bookingDate}
                              onChangeText={setBookingDate}
                            />
                            <TouchableOpacity style={styles.btnPrimary} onPress={handleBookAppointment}>
                              <Text style={styles.btnPrimaryText}>Confirm Booking</Text>
                            </TouchableOpacity>
                          </View>

                          <View style={styles.card}>
                            <Text style={styles.cardHeading}>My Booked Visits ({appointments.length})</Text>
                            {appointments.length === 0 ? (
                              <Text style={styles.emptyTxt}>No appointments booked yet.</Text>
                            ) : (
                              appointments.map((a) => (
                                <View key={a.id} style={styles.itemRow}>
                                  <View>
                                    <Text style={styles.itemTitle}>{a.dept}</Text>
                                    <Text style={styles.itemSub}>Date: {a.date} • CR: {a.regId}</Text>
                                  </View>
                                  <Text style={styles.badgeSuccess}>{a.status}</Text>
                                </View>
                              ))
                            )}
                          </View>
                        </View>
                      )}

                      {/* REPORTS */}
                      {patientTab === 'reports' && (
                        <View>
                          <View style={styles.card}>
                            <Text style={styles.cardHeading}>Upload Medical Investigation</Text>
                            <Text style={styles.helperTxt}>Uploaded photos are stored permanently under CR: {currentUser.kgmuRegId}</Text>
                            <Text style={styles.fieldLabel}>Report / Test Name</Text>
                            <TextInput
                              style={styles.inputBox}
                              placeholder="e.g. Ultrasound_Pelvis.jpg"
                              value={reportTitle}
                              onChangeText={setReportTitle}
                            />

                            <TouchableOpacity style={styles.pickerBox} onPress={handlePickPhoto}>
                              <Ionicons name="camera" size={20} color="#0b5ed7" style={{ marginRight: 6 }} />
                              <Text style={styles.pickerTxt}>
                                {selectedPhoto ? 'Photo Attached (Tap to change)' : 'Select Photo from Gallery'}
                              </Text>
                            </TouchableOpacity>

                            {selectedPhoto && (
                              <Image source={{ uri: selectedPhoto }} style={styles.thumbPreview} />
                            )}

                            <TouchableOpacity style={styles.btnPrimary} onPress={handleUploadReport}>
                              <Ionicons name="cloud-upload" size={16} color="#fff" style={{ marginRight: 6 }} />
                              <Text style={styles.btnPrimaryText}>Save Report to My CR ID</Text>
                            </TouchableOpacity>
                          </View>

                          <View style={styles.card}>
                            <Text style={styles.cardHeading}>My Reports ({reports.length})</Text>
                            {reports.length === 0 ? (
                              <Text style={styles.emptyTxt}>No reports uploaded yet.</Text>
                            ) : (
                              reports.map((r) => (
                                <TouchableOpacity
                                  key={r.id}
                                  style={styles.itemRow}
                                  onPress={() => setViewingRecord(r)}
                                >
                                  <View style={{ flex: 1, paddingRight: 8 }}>
                                    <Text style={styles.itemTitle}>{r.title}</Text>
                                    <Text style={styles.itemSub}>{r.date} • {r.facility}</Text>
                                  </View>
                                  <View style={styles.btnSmallView}>
                                    <Ionicons name="eye" size={13} color="#fff" style={{ marginRight: 3 }} />
                                    <Text style={styles.btnSmallText}>View</Text>
                                  </View>
                                </TouchableOpacity>
                              ))
                            )}
                          </View>
                        </View>
                      )}

                      {/* PRESCRIPTIONS */}
                      {patientTab === 'rx' && (
                        <View style={styles.card}>
                          <Text style={styles.cardHeading}>Doctor Prescriptions</Text>
                          <Text style={styles.helperTxt}>Prescriptions issued to your CR: {currentUser.kgmuRegId}</Text>
                          {prescriptions.length === 0 ? (
                            <Text style={styles.emptyTxt}>No prescriptions issued yet.</Text>
                          ) : (
                            prescriptions.map((rx) => (
                              <View key={rx.id} style={styles.rxContainer}>
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                                  <Text style={styles.itemTitle}>{rx.doctor}</Text>
                                  <Text style={styles.itemSub}>{rx.date}</Text>
                                </View>
                                <Text style={styles.rxMedBody}>{rx.medicines}</Text>
                                {rx.notes ? <Text style={styles.rxNotesText}>Advice: {rx.notes}</Text> : null}
                              </View>
                            ))
                          )}
                        </View>
                      )}

                      {/* FOLLOW-UP */}
                      {patientTab === 'followup' && (
                        <View style={styles.card}>
                          <Text style={styles.cardHeading}>Upcoming Follow-up Reminders</Text>
                          {followups.length === 0 ? (
                            <Text style={styles.emptyTxt}>No active follow-up reminders scheduled.</Text>
                          ) : (
                            followups.map((f) => (
                              <View key={f.id} style={styles.followupBox}>
                                <Ionicons name="alarm" size={24} color="#0b5ed7" style={{ marginRight: 10 }} />
                                <View style={{ flex: 1 }}>
                                  <Text style={styles.itemTitle}>Scheduled Date: {f.nextDate}</Text>
                                  <Text style={styles.itemSub}>{f.purpose}</Text>
                                </View>
                              </View>
                            ))
                          )}
                        </View>
                      )}

                      {/* CHAT / QUERIES */}
                      {patientTab === 'query' && (
                        <View>
                          <View style={styles.card}>
                            <Text style={styles.cardHeading}>Ask Attending Doctor</Text>
                            <TextInput
                              style={[styles.inputBox, { height: 70, textAlignVertical: 'top' }]}
                              multiline
                              placeholder="Type your medical query or symptoms..."
                              value={patientQueryInput}
                              onChangeText={setPatientQueryInput}
                            />
                            <TouchableOpacity style={styles.btnPrimary} onPress={handleSendQuery}>
                              <Text style={styles.btnPrimaryText}>Send Query to Doctor</Text>
                            </TouchableOpacity>
                          </View>

                          <View style={styles.card}>
                            <Text style={styles.cardHeading}>My Consultation Inquiries</Text>
                            {queries.length === 0 ? (
                              <Text style={styles.emptyTxt}>No queries submitted yet.</Text>
                            ) : (
                              queries.map((q) => (
                                <View key={q.id} style={styles.queryItem}>
                                  <Text style={styles.queryPatientText}>You ({q.date}): {q.text}</Text>
                                  {q.reply ? (
                                    <Text style={styles.queryDoctorReply}>Doctor Advice: {q.reply}</Text>
                                  ) : (
                                    <Text style={styles.queryPending}>Status: Awaiting Doctor Response</Text>
                                  )}
                                </View>
                              ))
                            )}
                          </View>
                        </View>
                      )}
                    </ScrollView>
                  </View>
                )}
              </View>
            )}

            {/* ========================================================= */}
            {/* 2. DOCTOR PANEL */}
            {/* ========================================================= */}
            {appRole === 'doctor' && (
              <View style={{ flex: 1 }}>
                <View style={[styles.navBarStrip, { backgroundColor: '#062b61' }]}>
                  <TouchableOpacity
                    style={[styles.navItem, doctorTab === 'patients' && styles.docNavItemActive]}
                    onPress={() => setDoctorTab('patients')}
                  >
                    <Ionicons name="chatbubbles" size={14} color="#fff" />
                    <Text style={[styles.navText, { color: '#fff' }]}>Patient Queries</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.navItem, doctorTab === 'rx' && styles.docNavItemActive]}
                    onPress={() => setDoctorTab('rx')}
                  >
                    <Ionicons name="create" size={14} color="#fff" />
                    <Text style={[styles.navText, { color: '#fff' }]}>Issue Rx</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.navItem, doctorTab === 'followup' && styles.docNavItemActive]}
                    onPress={() => setDoctorTab('followup')}
                  >
                    <Ionicons name="calendar" size={14} color="#fff" />
                    <Text style={[styles.navText, { color: '#fff' }]}>Set Follow-up</Text>
                  </TouchableOpacity>
                </View>

                <ScrollView contentContainerStyle={styles.scrollBody} keyboardShouldPersistTaps="handled">
                  <View style={[styles.profileBadgeCard, { backgroundColor: '#eef2ff' }]}>
                    <Ionicons name="medkit" size={32} color="#083b82" style={{ marginRight: 8 }} />
                    <View>
                      <Text style={styles.profileName}>Dr. P.K. Rai (Oncology Web Portal)</Text>
                      <Text style={styles.profileMeta}>Department of Radiotherapy & Oncology, KGMU</Text>
                    </View>
                  </View>

                  {/* DOCTOR QUERIES */}
                  {doctorTab === 'patients' && (
                    <View style={styles.card}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <Text style={styles.cardHeading}>Patient Inquiries ({allQueries.length})</Text>
                        <TouchableOpacity onPress={loadDoctorData}>
                          <Ionicons name="refresh" size={18} color="#0b5ed7" />
                        </TouchableOpacity>
                      </View>

                      {allQueries.length === 0 ? (
                        <Text style={styles.emptyTxt}>No incoming patient queries.</Text>
                      ) : (
                        allQueries.map((q) => (
                          <View key={q.id} style={styles.queryItem}>
                            <Text style={styles.itemTitle}>Patient CR ID: {q.regId} ({q.date})</Text>
                            <Text style={{ fontSize: 13, color: '#333', marginVertical: 4 }}>"{q.text}"</Text>

                            {q.reply ? (
                              <Text style={styles.queryDoctorReply}>Sent Advice: {q.reply}</Text>
                            ) : (
                              <View style={{ marginTop: 6 }}>
                                {activeReplyId === q.id ? (
                                  <View>
                                    <TextInput
                                      style={[styles.inputBox, { height: 60 }]}
                                      placeholder="Write advice for patient..."
                                      value={replyText}
                                      onChangeText={setReplyText}
                                    />
                                    <TouchableOpacity style={styles.btnSuccess} onPress={() => handleDoctorReply(q.id)}>
                                      <Text style={styles.btnPrimaryText}>Send Advice</Text>
                                    </TouchableOpacity>
                                  </View>
                                ) : (
                                  <TouchableOpacity style={styles.btnSmallView} onPress={() => setActiveReplyId(q.id)}>
                                    <Text style={styles.btnSmallText}>Reply to Query</Text>
                                  </TouchableOpacity>
                                )}
                              </View>
                            )}
                          </View>
                        ))
                      )}
                    </View>
                  )}

                  {/* DOCTOR WRITE RX */}
                  {doctorTab === 'rx' && (
                    <View style={styles.card}>
                      <Text style={styles.cardHeading}>Write & Publish Prescription</Text>
                      <Text style={styles.fieldLabel}>Target Patient CR ID</Text>
                      <TextInput
                        style={styles.inputBox}
                        placeholder="Enter patient's exact CR ID (e.g. CR-2026-9901)"
                        value={docTargetCR}
                        onChangeText={setDocTargetCR}
                      />
                      <Text style={styles.fieldLabel}>Medicines & Schedule</Text>
                      <TextInput
                        style={[styles.inputBox, { height: 90, textAlignVertical: 'top' }]}
                        multiline
                        placeholder="e.g. Tab Ondansetron 8mg (twice daily)&#10;Tab Paracetamol 650mg SOS"
                        value={docMedicines}
                        onChangeText={setDocMedicines}
                      />
                      <Text style={styles.fieldLabel}>Clinical Advice / Precautions</Text>
                      <TextInput
                        style={styles.inputBox}
                        placeholder="e.g. In case of high fever, visit emergency immediately."
                        value={docAdvice}
                        onChangeText={setDocAdvice}
                      />
                      <TouchableOpacity style={styles.btnPrimary} onPress={handleDoctorSubmitRx}>
                        <Text style={styles.btnPrimaryText}>Publish Prescription to Patient</Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  {/* DOCTOR SET FOLLOW-UP */}
                  {doctorTab === 'followup' && (
                    <View style={styles.card}>
                      <Text style={styles.cardHeading}>Schedule Patient Follow-up</Text>
                      <Text style={styles.fieldLabel}>Target Patient CR ID</Text>
                      <TextInput
                        style={styles.inputBox}
                        placeholder="Enter Patient CR ID"
                        value={docTargetCR}
                        onChangeText={setDocTargetCR}
                      />
                      <Text style={styles.fieldLabel}>Follow-up Date (YYYY-MM-DD)</Text>
                      <TextInput
                        style={styles.inputBox}
                        value={docFollowupDate}
                        onChangeText={setDocFollowupDate}
                      />
                      <Text style={styles.fieldLabel}>Follow-up Objective</Text>
                      <TextInput
                        style={styles.inputBox}
                        placeholder="e.g. Post-Chemo Cycle-2 CBC Review"
                        value={docFollowupNote}
                        onChangeText={setDocFollowupNote}
                      />
                      <TouchableOpacity style={styles.btnSuccess} onPress={handleDoctorSubmitFollowup}>
                        <Text style={styles.btnPrimaryText}>Set Follow-up Reminder</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </ScrollView>
              </View>
            )}

          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeContainer: { flex: 1, backgroundColor: '#f8fafc' },
  headerBar: {
    backgroundColor: '#083b82',
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 3,
    borderBottomColor: '#ffc107'
  },
  headerTitle: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' },
  headerSub: { color: '#cbd5e1', fontSize: 11 },

  roleToggleGroup: { flexDirection: 'row', backgroundColor: '#062b61', borderRadius: 6, padding: 3 },
  roleBtn: { flexDirection: 'row', alignItems: 'center', paddingVertical: 5, paddingHorizontal: 8, borderRadius: 4 },
  roleBtnActive: { backgroundColor: '#ffc107' },
  roleBtnText: { color: '#ffffff', fontSize: 11, fontWeight: 'bold', marginLeft: 4 },
  roleBtnTextActive: { color: '#083b82' },

  navBarStrip: { flexDirection: 'row', backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0', elevation: 1 },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 9 },
  navItemActive: { borderBottomWidth: 3, borderBottomColor: '#0b5ed7' },
  docNavItemActive: { backgroundColor: '#0b5ed7', borderRadius: 4 },
  navText: { fontSize: 11, color: '#64748b', marginTop: 2, fontWeight: '600' },
  navTextActive: { color: '#0b5ed7', fontWeight: 'bold' },

  scrollBody: { padding: 14, paddingBottom: 40 },
  profileBadgeCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#ffffff', padding: 12, borderRadius: 8, marginBottom: 12, elevation: 1 },
  profileName: { fontSize: 14, fontWeight: 'bold', color: '#1e293b' },
  profileMeta: { fontSize: 11, color: '#64748b', marginTop: 2 },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', padding: 6, borderWidth: 1, borderColor: '#dc3545', borderRadius: 6 },
  logoutText: { color: '#dc3545', fontSize: 11, fontWeight: 'bold', marginLeft: 3 },

  card: { backgroundColor: '#ffffff', borderRadius: 10, padding: 16, marginBottom: 14, elevation: 1, borderWidth: 1, borderColor: '#e2e8f0' },
  cardHeading: { fontSize: 15, fontWeight: 'bold', color: '#083b82', marginBottom: 6 },
  helperTxt: { fontSize: 11, color: '#64748b', marginBottom: 12 },
  emptyTxt: { fontSize: 12, color: '#888', fontStyle: 'italic', marginVertical: 8 },
  fieldLabel: { fontSize: 12, fontWeight: '600', color: '#334155', marginTop: 8, marginBottom: 4 },
  inputBox: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 6, paddingHorizontal: 12, height: 42, backgroundColor: '#ffffff', fontSize: 13 },

  pillContainer: { flexDirection: 'row', backgroundColor: '#e2e8f0', borderRadius: 8, padding: 3, marginBottom: 14 },
  pillBtn: { flex: 1, paddingVertical: 9, alignItems: 'center', borderRadius: 6 },
  pillActive: { backgroundColor: '#0b5ed7' },
  pillText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  pillTextActive: { color: '#ffffff' },

  deptChip: { padding: 9, borderRadius: 6, borderWidth: 1, borderColor: '#e2e8f0', backgroundColor: '#f8fafc', marginBottom: 6 },
  deptChipActive: { borderColor: '#0b5ed7', backgroundColor: '#eff6ff' },
  deptChipText: { fontSize: 12, color: '#334155' },
  deptChipTextActive: { color: '#0b5ed7', fontWeight: 'bold' },

  btnPrimary: { backgroundColor: '#0b5ed7', borderRadius: 6, height: 44, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 12 },
  btnSuccess: { backgroundColor: '#198754', borderRadius: 6, height: 44, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 12 },
  btnPrimaryText: { color: '#ffffff', fontSize: 13, fontWeight: 'bold' },

  itemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  itemTitle: { fontSize: 13, fontWeight: 'bold', color: '#1e293b' },
  itemSub: { fontSize: 11, color: '#64748b', marginTop: 2 },
  badgeSuccess: { color: '#198754', fontWeight: 'bold', fontSize: 11 },

  pickerBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#0b5ed7', borderStyle: 'dashed', padding: 12, borderRadius: 6, backgroundColor: '#eff6ff', marginTop: 8 },
  pickerTxt: { color: '#0b5ed7', fontSize: 12, fontWeight: 'bold' },
  thumbPreview: { width: '100%', height: 160, borderRadius: 6, marginTop: 10, resizeMode: 'cover' },
  btnSmallView: { backgroundColor: '#198754', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 4, flexDirection: 'row', alignItems: 'center' },
  btnSmallText: { color: '#ffffff', fontSize: 11, fontWeight: 'bold' },

  rxContainer: { backgroundColor: '#f8fafc', borderRadius: 6, padding: 12, marginBottom: 10, borderLeftWidth: 4, borderLeftColor: '#0b5ed7' },
  rxMedBody: { fontSize: 13, color: '#1e293b', lineHeight: 20 },
  rxNotesText: { fontSize: 11, color: '#dc3545', marginTop: 6, fontWeight: '500' },

  followupBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#eff6ff', padding: 12, borderRadius: 8, marginBottom: 8, borderWidth: 1, borderColor: '#bfdbfe' },
  queryItem: { backgroundColor: '#f8fafc', padding: 12, borderRadius: 6, marginBottom: 8, borderWidth: 1, borderColor: '#e2e8f0' },
  queryPatientText: { fontSize: 13, fontWeight: '600', color: '#1e293b' },
  queryDoctorReply: { fontSize: 12, color: '#198754', marginTop: 6, fontWeight: '600', backgroundColor: '#d1e7dd', padding: 8, borderRadius: 4 },
  queryPending: { fontSize: 11, color: '#b02a37', marginTop: 4, fontStyle: 'italic' },

  viewerBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', padding: 14 },
  viewerCard: { backgroundColor: '#ffffff', borderRadius: 10, padding: 16, maxHeight: '85%' },
  viewerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#e2e8f0', paddingBottom: 8 },
  viewerTitle: { fontSize: 15, fontWeight: 'bold', color: '#083b82' },
  viewerSub: { fontSize: 11, color: '#64748b', marginTop: 2 },
  infoBadge: { backgroundColor: '#eff6ff', padding: 8, borderRadius: 6, marginVertical: 8 },
  infoBadgeLabel: { fontSize: 11, color: '#0b5ed7', fontWeight: 'bold' },
  infoBadgeVal: { fontSize: 13, fontWeight: '600', color: '#1e293b', marginTop: 2 },
  fullViewerImg: { width: width - 60, height: 360, borderRadius: 6, marginTop: 10 },

  loadingBox: { backgroundColor: '#ffffff', padding: 20, borderRadius: 8, alignItems: 'center' },
  loadingTxt: { marginTop: 10, fontSize: 12, fontWeight: '600', color: '#333' }
});
