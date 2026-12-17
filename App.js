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
const BACKEND_URL = Platform.select({
  web: 'http://localhost:5000',
  android: 'http://192.168.18.37:5000',
  default: 'http://192.168.18.37:5000'
});

export default function App() {
  const [appRole, setAppRole] = useState('patient'); // 'patient' | 'doctor'
  const [authTab, setAuthTab] = useState('signup');
  const [currentUser, setCurrentUser] = useState(null);

  // New Registration Fields
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regCR, setRegCR] = useState('');
  const [regPass, setRegPass] = useState('');
  const [regPhoto, setRegPhoto] = useState(null);

  // Login Fields
  const [loginId, setLoginId] = useState('');
  const [loginPass, setLoginPass] = useState('');

  // Patient Sub-tabs
  const [patientTab, setPatientTab] = useState('appointments');
  const [doctorTab, setDoctorTab] = useState('patients');

  // Loading & Record Viewer Modal
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState('');
  const [viewingRecord, setViewingRecord] = useState(null);

  // State Stores
  const [appointments, setAppointments] = useState([]);
  const [reports, setReports] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [followups, setFollowups] = useState([]);
  const [queries, setQueries] = useState([]);

  // Form Inputs
  const [bookingDept, setBookingDept] = useState('Radiation Oncology Unit-1');
  const [bookingDate, setBookingDate] = useState('2026-11-05');
  const [reportTitle, setReportTitle] = useState('');
  const [reportPhoto, setReportPhoto] = useState(null);
  const [queryInput, setQueryInput] = useState('');

  // Doctor Form Inputs
  const [allQueries, setAllQueries] = useState([]);
  const [docTargetCR, setDocTargetCR] = useState('');
  const [docMeds, setDocMeds] = useState('');
  const [docAdvice, setDocAdvice] = useState('');
  const [docFollowupDate, setDocFollowupDate] = useState('2026-11-20');
  const [docFollowupNote, setDocFollowupNote] = useState('');
  const [replyActiveId, setReplyActiveId] = useState(null);
  const [replyText, setReplyText] = useState('');

  // Helper fetch with fallback
  const apiCall = async (endpoint, method = 'GET', body = null) => {
    try {
      const options = {
        method,
        headers: { 'Content-Type': 'application/json' }
      };
      if (body) options.body = JSON.stringify(body);
      const res = await fetch(`${BACKEND_URL}${endpoint}`, options);
      return await res.json();
    } catch (e) {
      console.log(`Backend offline on ${endpoint}:`, e.message);
      return null;
    }
  };

  // Load Patient Data
  const loadPatientData = async (crId) => {
    const appts = await apiCall(`/api/appointments?regId=${crId}`);
    const reps = await apiCall(`/api/reports?regId=${crId}`);
    const rxs = await apiCall(`/api/prescriptions?regId=${crId}`);
    const fws = await apiCall(`/api/followups?regId=${crId}`);
    const qrs = await apiCall(`/api/queries?regId=${crId}`);

    if (Array.isArray(appts)) setAppointments(appts);
    if (Array.isArray(reps)) setReports(reps);
    if (Array.isArray(rxs)) setPrescriptions(rxs);
    if (Array.isArray(fws)) setFollowups(fws);
    if (Array.isArray(qrs)) setQueries(qrs);
  };

  const loadDoctorData = async () => {
    const qrs = await apiCall('/api/queries');
    if (Array.isArray(qrs)) setAllQueries(qrs);
  };

  useEffect(() => {
    if (currentUser?.kgmuRegId) {
      loadPatientData(currentUser.kgmuRegId);
    }
  }, [currentUser]);

  useEffect(() => {
    if (appRole === 'doctor') {
      loadDoctorData();
    }
  }, [appRole]);

  // Gallery Picker for Profile & Reports
  const pickImage = async (isProfile = false) => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Permission Required', 'Gallery access is needed.');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        quality: 0.5,
        base64: true
      });
      if (!res.canceled && res.assets && res.assets.length > 0) {
        const base64Data = `data:image/jpeg;base64,${res.assets[0].base64}`;
        if (isProfile) setRegPhoto(base64Data);
        else setReportPhoto(base64Data);
      }
    } catch (err) {
      Alert.alert('Picker Error', err.message);
    }
  };

  // 1. REGISTER NEW USER
  const handleRegister = async () => {
    if (!regName.trim() || !regPhone.trim() || !regPass.trim()) {
      Alert.alert('Required Fields', 'Please enter Name, Phone Number, and Password.');
      return;
    }

    const assignedCR = regCR.trim() || `CR-${Date.now().toString().slice(-6)}`;
    const userObj = {
      name: regName.trim(),
      email: regEmail.trim() || 'No email provided',
      contact: regPhone.trim(),
      kgmuRegId: assignedCR,
      photo: regPhoto,
      password: regPass
    };

    setIsLoading(true);
    setLoadingMsg('Creating new clinical account...');
    const backendRes = await apiCall('/api/auth/signup', 'POST', userObj);
    setIsLoading(false);

    if (backendRes && !backendRes.error) {
      Alert.alert('Account Created', `Welcome ${regName.trim()}! Please sign in.`);
      setLoginId(regPhone.trim());
      setAuthTab('login');
    } else {
      // Fallback local registration
      setCurrentUser(userObj);
      Alert.alert('Welcome', `Logged in as ${userObj.name} (CR: ${userObj.kgmuRegId})`);
    }
  };

  // 2. LOGIN USER
  const handleLogin = async () => {
    if (!loginId.trim() || !loginPass.trim()) {
      Alert.alert('Required', 'Please enter Phone / CR ID and Password.');
      return;
    }

    setIsLoading(true);
    setLoadingMsg('Signing in...');
    const res = await apiCall('/api/auth/login', 'POST', {
      userIdOrPhone: loginId.trim(),
      password: loginPass
    });
    setIsLoading(false);

    if (res && res.user) {
      setCurrentUser(res.user);
    } else {
      // Client-side fallback login
      setCurrentUser({
        name: regName.trim() || 'Patient ' + loginId.slice(-4),
        email: regEmail.trim() || `${loginId}@hospital.org`,
        contact: loginId,
        kgmuRegId: loginId.includes('CR') ? loginId : `CR-${loginId.slice(-4)}`,
        photo: regPhoto
      });
    }
  };

  // 3. LOGOUT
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

  // 4. UPLOAD REPORT
  const handleUploadReport = async () => {
    if (!reportTitle.trim()) {
      Alert.alert('Required', 'Please enter report title.');
      return;
    }

    setIsLoading(true);
    setLoadingMsg('Uploading report to patient CR ID...');
    const rep = {
      id: 'rep_' + Date.now(),
      regId: currentUser.kgmuRegId,
      title: reportTitle.trim(),
      date: new Date().toISOString().slice(0, 10),
      facility: 'KGMU Oncology Diagnostic Unit',
      imageUrl: reportPhoto || 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800'
    };

    await apiCall('/api/reports', 'POST', rep);
    setReports([rep, ...reports]);
    setReportTitle('');
    setReportPhoto(null);
    setIsLoading(false);
    Alert.alert('Report Saved', `Attached to CR: ${currentUser.kgmuRegId}`);
  };

  // 5. BOOK APPOINTMENT
  const handleBookAppt = async () => {
    const apt = {
      id: 'apt_' + Date.now(),
      dept: bookingDept,
      date: bookingDate,
      regId: currentUser.kgmuRegId,
      patientName: currentUser.name,
      status: 'Confirmed'
    };
    await apiCall('/api/appointments', 'POST', apt);
    setAppointments([apt, ...appointments]);
    Alert.alert('Slot Confirmed', `${bookingDept} on ${bookingDate}.`);
  };

  // 6. PATIENT SUBMITS QUERY
  const handleSendQuery = async () => {
    if (!queryInput.trim()) return;
    const q = {
      id: 'q_' + Date.now(),
      regId: currentUser.kgmuRegId,
      text: queryInput.trim(),
      reply: '',
      date: new Date().toISOString().slice(0, 10)
    };
    await apiCall('/api/queries', 'POST', q);
    setQueries([q, ...queries]);
    setQueryInput('');
    Alert.alert('Query Sent', 'Your consultation question was forwarded.');
  };

  // 7. DOCTOR ISSUES RX
  const handleDoctorSubmitRx = async () => {
    if (!docTargetCR.trim() || !docMeds.trim()) {
      Alert.alert('Required', 'Patient CR ID and Medicines are required.');
      return;
    }
    const rx = {
      id: 'rx_' + Date.now(),
      regId: docTargetCR.trim(),
      doctor: 'Dr. P.K. Rai (Oncology)',
      date: new Date().toISOString().slice(0, 10),
      medicines: docMeds.trim(),
      notes: docAdvice.trim()
    };
    await apiCall('/api/prescriptions', 'POST', rx);
    setDocMeds('');
    setDocAdvice('');
    Alert.alert('Rx Published', `Prescription sent to CR: ${docTargetCR.trim()}`);
  };

  // 8. DOCTOR SETS FOLLOW-UP
  const handleDoctorSubmitFollowup = async () => {
    if (!docTargetCR.trim()) {
      Alert.alert('Required', 'Enter Patient CR ID.');
      return;
    }
    const fw = {
      id: 'f_' + Date.now(),
      regId: docTargetCR.trim(),
      nextDate: docFollowupDate,
      purpose: docFollowupNote.trim() || 'Routine Oncology Follow-up Review'
    };
    await apiCall('/api/followups', 'POST', fw);
    setDocFollowupNote('');
    Alert.alert('Follow-up Scheduled', `Reminder sent to CR: ${docTargetCR.trim()}`);
  };

  // 9. DOCTOR REPLIES TO QUERY
  const handleDoctorReply = async (queryId) => {
    if (!replyText.trim()) return;
    await apiCall('/api/queries/reply', 'POST', { queryId, reply: replyText.trim() });
    setAllQueries(allQueries.map(q => q.id === queryId ? { ...q, reply: replyText.trim() } : q));
    setReplyText('');
    setReplyActiveId(null);
    Alert.alert('Replied', 'Advice sent to patient.');
  };

  return (
    <SafeAreaView style={styles.safeContainer}>
      <StatusBar barStyle="light-content" backgroundColor="#062b61" />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={styles.appShell}>

            {/* FULLSCREEN POPUP VIEWER */}
            <Modal visible={!!viewingRecord} transparent animationType="slide">
              <View style={styles.modalBackdrop}>
                <View style={styles.viewerModalCard}>
                  <View style={styles.viewerHeader}>
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={styles.viewerTitle} numberOfLines={1}>{viewingRecord?.title}</Text>
                      <Text style={styles.viewerSub}>CR: {viewingRecord?.regId} • Date: {viewingRecord?.date}</Text>
                    </View>
                    <TouchableOpacity onPress={() => setViewingRecord(null)}>
                      <Ionicons name="close-circle" size={26} color="#dc3545" />
                    </TouchableOpacity>
                  </View>

                  <ScrollView contentContainerStyle={{ paddingVertical: 10 }}>
                    {viewingRecord?.imageUrl && (
                      <View style={{ alignItems: 'center' }}>
                        <Image
                          source={{ uri: viewingRecord.imageUrl }}
                          style={styles.viewerFullImage}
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

            {/* LOADING SPINNER MODAL */}
            <Modal transparent visible={isLoading} animationType="fade">
              <View style={styles.modalBackdrop}>
                <View style={styles.loaderBox}>
                  <ActivityIndicator size="large" color="#0b5ed7" />
                  <Text style={styles.loaderTxt}>{loadingMsg}</Text>
                </View>
              </View>
            </Modal>

            {/* RESPONSIVE FLUID HEADER */}
            <View style={styles.headerBar}>
              <View style={styles.headerBranding}>
                <View style={styles.headerIconCircle}>
                  <Ionicons name="medical" size={16} color="#062b61" />
                </View>
                <View style={{ flexShrink: 1 }}>
                  <Text style={styles.headerTitle} numberOfLines={1}>KGMU Oncology</Text>
                  <Text style={styles.headerSubtitle} numberOfLines={1}>Cancer Care App (MVP)</Text>
                </View>
              </View>

              {/* DUAL ROLE SWITCHER */}
              <View style={styles.roleToggle}>
                <TouchableOpacity
                  style={[styles.roleBtn, appRole === 'patient' && styles.roleBtnActive]}
                  onPress={() => setAppRole('patient')}
                >
                  <Ionicons name="person" size={11} color={appRole === 'patient' ? '#062b61' : '#fff'} />
                  <Text style={[styles.roleBtnText, appRole === 'patient' && styles.roleBtnTextActive]}>Patient</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.roleBtn, appRole === 'doctor' && styles.roleBtnActive]}
                  onPress={() => setAppRole('doctor')}
                >
                  <Ionicons name="medkit" size={11} color={appRole === 'doctor' ? '#062b61' : '#fff'} />
                  <Text style={[styles.roleBtnText, appRole === 'doctor' && styles.roleBtnTextActive]}>Doctor</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* ======================================================== */}
            {/* 1. PATIENT APP */}
            {/* ======================================================== */}
            {appRole === 'patient' && (
              <View style={{ flex: 1 }}>
                {!currentUser ? (
                  /* REGISTRATION & LOGIN FORM */
                  <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                  >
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
                          <Text style={styles.cardHeading}>Patient Account Registration</Text>
                          <Text style={styles.helperTxt}>Create a unique record. Add your name, email, and photo.</Text>

                          {/* Profile Photo Picker */}
                          <View style={{ alignItems: 'center', marginVertical: 8 }}>
                            <TouchableOpacity onPress={() => pickImage(true)} style={styles.photoPickerCircle}>
                              {regPhoto ? (
                                <Image source={{ uri: regPhoto }} style={styles.photoPickerPreview} />
                              ) : (
                                <View style={{ alignItems: 'center' }}>
                                  <Ionicons name="camera" size={24} color="#062b61" />
                                  <Text style={styles.photoPickerLabel}>Add Photo</Text>
                                </View>
                              )}
                            </TouchableOpacity>
                          </View>

                          <Text style={styles.fieldLabel}>Full Patient Name</Text>
                          <TextInput
                            style={styles.inputBox}
                            placeholder="e.g. Ritik Shahi"
                            placeholderTextColor="#94a3b8"
                            value={regName}
                            onChangeText={setRegName}
                          />

                          <Text style={styles.fieldLabel}>Email Address</Text>
                          <TextInput
                            style={styles.inputBox}
                            placeholder="e.g. ritik@gmail.com"
                            placeholderTextColor="#94a3b8"
                            keyboardType="email-address"
                            autoCapitalize="none"
                            value={regEmail}
                            onChangeText={setRegEmail}
                          />

                          <Text style={styles.fieldLabel}>Phone Number</Text>
                          <TextInput
                            style={styles.inputBox}
                            placeholder="10-digit mobile number"
                            placeholderTextColor="#94a3b8"
                            keyboardType="phone-pad"
                            value={regPhone}
                            onChangeText={setRegPhone}
                          />

                          <Text style={styles.fieldLabel}>KGMU Registration ID (CR No.)</Text>
                          <TextInput
                            style={styles.inputBox}
                            placeholder="e.g. CR-2026-8801"
                            placeholderTextColor="#94a3b8"
                            autoCapitalize="characters"
                            value={regCR}
                            onChangeText={setRegCR}
                          />

                          <Text style={styles.fieldLabel}>Password</Text>
                          <TextInput
                            style={styles.inputBox}
                            placeholder="Choose your password"
                            placeholderTextColor="#94a3b8"
                            secureTextEntry
                            value={regPass}
                            onChangeText={setRegPass}
                          />

                          <TouchableOpacity style={styles.btnSuccess} onPress={handleRegister}>
                            <Text style={styles.btnPrimaryText}>Create Personal Profile</Text>
                          </TouchableOpacity>
                        </View>
                      ) : (
                        <View>
                          <Text style={styles.cardHeading}>Sign In to Patient Portal</Text>
                          <Text style={styles.helperTxt}>Sign in with your registered phone number or CR ID and password.</Text>

                          <Text style={styles.fieldLabel}>Phone Number or CR ID</Text>
                          <TextInput
                            style={styles.inputBox}
                            placeholder="e.g. 9876543210 or CR-2026-8801"
                            placeholderTextColor="#94a3b8"
                            autoCapitalize="none"
                            value={loginId}
                            onChangeText={setLoginId}
                          />

                          <Text style={styles.fieldLabel}>Password</Text>
                          <TextInput
                            style={styles.inputBox}
                            placeholder="Enter password"
                            placeholderTextColor="#94a3b8"
                            secureTextEntry
                            value={loginPass}
                            onChangeText={setLoginPass}
                          />

                          <TouchableOpacity style={styles.btnPrimary} onPress={handleLogin}>
                            <Text style={styles.btnPrimaryText}>Sign In</Text>
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  </ScrollView>
                ) : (
                  /* LOGGED IN PATIENT DASHBOARD */
                  <View style={{ flex: 1 }}>
                    {/* Patient Profile Card */}
                    <View style={styles.profileBadgeCard}>
                      {currentUser.photo ? (
                        <Image source={{ uri: currentUser.photo }} style={styles.profileImgAvatar} />
                      ) : (
                        <Ionicons name="person-circle" size={42} color="#062b61" style={{ marginRight: 8 }} />
                      )}
                      <View style={{ flex: 1, paddingLeft: 6 }}>
                        <Text style={styles.profileName} numberOfLines={1}>{currentUser.name}</Text>
                        <Text style={styles.profileMeta} numberOfLines={1}>CR: {currentUser.kgmuRegId}</Text>
                        {currentUser.email ? (
                          <Text style={styles.profileEmail} numberOfLines={1}>{currentUser.email}</Text>
                        ) : null}
                      </View>
                      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
                        <Ionicons name="power" size={13} color="#dc3545" />
                        <Text style={styles.logoutText}>Logout</Text>
                      </TouchableOpacity>
                    </View>

                    {/* Patient Navigation Strip */}
                    <View style={styles.navBarStrip}>
                      <TouchableOpacity
                        style={[styles.navItem, patientTab === 'appointments' && styles.navItemActive]}
                        onPress={() => setPatientTab('appointments')}
                      >
                        <Ionicons name="calendar" size={13} color={patientTab === 'appointments' ? '#062b61' : '#64748b'} />
                        <Text style={[styles.navText, patientTab === 'appointments' && styles.navTextActive]}>Appts</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.navItem, patientTab === 'reports' && styles.navItemActive]}
                        onPress={() => setPatientTab('reports')}
                      >
                        <Ionicons name="document-text" size={13} color={patientTab === 'reports' ? '#062b61' : '#64748b'} />
                        <Text style={[styles.navText, patientTab === 'reports' && styles.navTextActive]}>Reports</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.navItem, patientTab === 'rx' && styles.navItemActive]}
                        onPress={() => setPatientTab('rx')}
                      >
                        <Ionicons name="medkit" size={13} color={patientTab === 'rx' ? '#062b61' : '#64748b'} />
                        <Text style={[styles.navText, patientTab === 'rx' && styles.navTextActive]}>Rx</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.navItem, patientTab === 'followup' && styles.navItemActive]}
                        onPress={() => setPatientTab('followup')}
                      >
                        <Ionicons name="notifications" size={13} color={patientTab === 'followup' ? '#062b61' : '#64748b'} />
                        <Text style={[styles.navText, patientTab === 'followup' && styles.navTextActive]}>Follow-up</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.navItem, patientTab === 'query' && styles.navItemActive]}
                        onPress={() => setPatientTab('query')}
                      >
                        <Ionicons name="chatbubbles" size={13} color={patientTab === 'query' ? '#062b61' : '#64748b'} />
                        <Text style={[styles.navText, patientTab === 'query' && styles.navTextActive]}>Ask Doctor</Text>
                      </TouchableOpacity>
                    </View>

                    <ScrollView
                      contentContainerStyle={styles.scrollContent}
                      keyboardShouldPersistTaps="handled"
                      showsVerticalScrollIndicator={false}
                    >
                      {/* SUBTAB: APPOINTMENTS */}
                      {patientTab === 'appointments' && (
                        <View>
                          <View style={styles.card}>
                            <Text style={styles.cardHeading}>Book Oncology Appointment</Text>
                            <Text style={styles.fieldLabel}>Department / Unit</Text>
                            {['Radiation Oncology Unit-1', 'Surgical Oncology Unit-2', 'Medical Oncology'].map((d) => (
                              <TouchableOpacity
                                key={d}
                                style={[styles.deptChip, bookingDept === d && styles.deptChipActive]}
                                onPress={() => setBookingDept(d)}
                              >
                                <Text style={[styles.deptChipText, bookingDept === d && styles.deptChipTextActive]}>{d}</Text>
                              </TouchableOpacity>
                            ))}
                            <Text style={styles.fieldLabel}>Date (YYYY-MM-DD)</Text>
                            <TextInput
                              style={styles.inputBox}
                              value={bookingDate}
                              onChangeText={setBookingDate}
                            />
                            <TouchableOpacity style={styles.btnPrimary} onPress={handleBookAppt}>
                              <Text style={styles.btnPrimaryText}>Confirm Slot</Text>
                            </TouchableOpacity>
                          </View>

                          <View style={styles.card}>
                            <Text style={styles.cardHeading}>Scheduled Visits ({appointments.length})</Text>
                            {appointments.length === 0 ? (
                              <Text style={styles.emptyTxt}>No appointments booked yet.</Text>
                            ) : (
                              appointments.map((a) => (
                                <View key={a.id} style={styles.itemRow}>
                                  <View style={{ flex: 1 }}>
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

                      {/* SUBTAB: REPORTS UPLOAD */}
                      {patientTab === 'reports' && (
                        <View>
                          <View style={styles.card}>
                            <Text style={styles.cardHeading}>Basic Reports Upload (MVP)</Text>
                            <Text style={styles.helperTxt}>Attach image from gallery and link to your CR ID.</Text>
                            <Text style={styles.fieldLabel}>Report / Test Title</Text>
                            <TextInput
                              style={styles.inputBox}
                              placeholder="e.g. Ultrasound_Pelvis.jpg"
                              placeholderTextColor="#94a3b8"
                              value={reportTitle}
                              onChangeText={setReportTitle}
                            />
                            <TouchableOpacity style={styles.pickerBox} onPress={() => pickImage(false)}>
                              <Ionicons name="camera" size={18} color="#062b61" style={{ marginRight: 6 }} />
                              <Text style={styles.pickerTxt}>
                                {reportPhoto ? 'Photo Attached (Tap to change)' : 'Select Report Photo'}
                              </Text>
                            </TouchableOpacity>

                            {reportPhoto && (
                              <Image source={{ uri: reportPhoto }} style={styles.thumbPreview} />
                            )}

                            <TouchableOpacity style={styles.btnPrimary} onPress={handleUploadReport}>
                              <Ionicons name="cloud-upload" size={15} color="#fff" style={{ marginRight: 6 }} />
                              <Text style={styles.btnPrimaryText}>Save Report to Profile</Text>
                            </TouchableOpacity>
                          </View>

                          <View style={styles.card}>
                            <Text style={styles.cardHeading}>Saved Reports ({reports.length})</Text>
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
                                    <Ionicons name="eye" size={12} color="#fff" style={{ marginRight: 3 }} />
                                    <Text style={styles.btnSmallText}>View</Text>
                                  </View>
                                </TouchableOpacity>
                              ))
                            )}
                          </View>
                        </View>
                      )}

                      {/* SUBTAB: RX */}
                      {patientTab === 'rx' && (
                        <View style={styles.card}>
                          <Text style={styles.cardHeading}>Doctor Prescriptions (Rx)</Text>
                          {prescriptions.length === 0 ? (
                            <Text style={styles.emptyTxt}>No active prescriptions for this CR ID.</Text>
                          ) : (
                            prescriptions.map((rx) => (
                              <View key={rx.id} style={styles.rxContainer}>
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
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

                      {/* SUBTAB: FOLLOW-UP */}
                      {patientTab === 'followup' && (
                        <View style={styles.card}>
                          <Text style={styles.cardHeading}>Follow-up Reminders</Text>
                          {followups.length === 0 ? (
                            <Text style={styles.emptyTxt}>No follow-up dates scheduled yet.</Text>
                          ) : (
                            followups.map((f) => (
                              <View key={f.id} style={styles.followupBox}>
                                <Ionicons name="alarm" size={22} color="#062b61" style={{ marginRight: 8 }} />
                                <View style={{ flex: 1 }}>
                                  <Text style={styles.itemTitle}>Scheduled: {f.nextDate}</Text>
                                  <Text style={styles.itemSub}>{f.purpose}</Text>
                                </View>
                              </View>
                            ))
                          )}
                        </View>
                      )}

                      {/* SUBTAB: ASYNC DOCTOR CHAT */}
                      {patientTab === 'query' && (
                        <View>
                          <View style={styles.card}>
                            <Text style={styles.cardHeading}>Ask Attending Doctor (Async Chat)</Text>
                            <Text style={styles.helperTxt}>Cost-effective communication without paid SMS fees.</Text>
                            <TextInput
                              style={[styles.inputBox, { height: 65, textAlignVertical: 'top' }]}
                              multiline
                              placeholder="Describe your current symptoms..."
                              placeholderTextColor="#94a3b8"
                              value={queryInput}
                              onChangeText={setQueryInput}
                            />
                            <TouchableOpacity style={styles.btnPrimary} onPress={handleSendQuery}>
                              <Ionicons name="paper-plane" size={14} color="#fff" style={{ marginRight: 6 }} />
                              <Text style={styles.btnPrimaryText}>Send Query to Doctor</Text>
                            </TouchableOpacity>
                          </View>

                          <View style={styles.card}>
                            <Text style={styles.cardHeading}>My Consultations</Text>
                            {queries.length === 0 ? (
                              <Text style={styles.emptyTxt}>No inquiries submitted yet.</Text>
                            ) : (
                              queries.map((q) => (
                                <View key={q.id} style={styles.queryItem}>
                                  <Text style={styles.queryPatientText}>You ({q.date}): {q.text}</Text>
                                  {q.reply ? (
                                    <Text style={styles.queryDoctorReply}>Doctor: {q.reply}</Text>
                                  ) : (
                                    <Text style={styles.queryPending}>Status: Awaiting Doctor Review</Text>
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

            {/* ======================================================== */}
            {/* 2. DOCTOR PANEL */}
            {/* ======================================================== */}
            {appRole === 'doctor' && (
              <View style={{ flex: 1, backgroundColor: '#f1f5f9' }}>
                <View style={[styles.navBarStrip, { backgroundColor: '#062b61' }]}>
                  <TouchableOpacity
                    style={[styles.navItem, doctorTab === 'patients' && styles.docNavItemActive]}
                    onPress={() => setDoctorTab('patients')}
                  >
                    <Ionicons name="chatbubbles" size={13} color="#fff" />
                    <Text style={[styles.navText, { color: '#fff' }]}>Queries</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.navItem, doctorTab === 'rx' && styles.docNavItemActive]}
                    onPress={() => setDoctorTab('rx')}
                  >
                    <Ionicons name="create" size={13} color="#fff" />
                    <Text style={[styles.navText, { color: '#fff' }]}>Write Rx</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.navItem, doctorTab === 'followup' && styles.docNavItemActive]}
                    onPress={() => setDoctorTab('followup')}
                  >
                    <Ionicons name="calendar" size={13} color="#fff" />
                    <Text style={[styles.navText, { color: '#fff' }]}>Follow-up</Text>
                  </TouchableOpacity>
                </View>

                <ScrollView
                  contentContainerStyle={styles.scrollContent}
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                >
                  <View style={[styles.profileBadgeCard, { backgroundColor: '#e2e8f0' }]}>
                    <Ionicons name="medkit" size={30} color="#062b61" style={{ marginRight: 8 }} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.profileName}>Dr. P.K. Rai (Oncology Web Panel)</Text>
                      <Text style={styles.profileMeta}>Department of Radiotherapy & Oncology, KGMU</Text>
                    </View>
                  </View>

                  {/* DOCTOR: QUERIES */}
                  {doctorTab === 'patients' && (
                    <View style={styles.card}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <Text style={styles.cardHeading}>Patient Queries ({allQueries.length})</Text>
                        <TouchableOpacity onPress={loadDoctorData}>
                          <Ionicons name="refresh" size={16} color="#062b61" />
                        </TouchableOpacity>
                      </View>

                      {allQueries.length === 0 ? (
                        <Text style={styles.emptyTxt}>No incoming inquiries.</Text>
                      ) : (
                        allQueries.map((q) => (
                          <View key={q.id} style={styles.queryItem}>
                            <Text style={styles.itemTitle}>CR ID: {q.regId} ({q.date})</Text>
                            <Text style={{ fontSize: 13, color: '#334155', marginVertical: 4 }}>"{q.text}"</Text>

                            {q.reply ? (
                              <Text style={styles.queryDoctorReply}>Sent Advice: {q.reply}</Text>
                            ) : (
                              <View style={{ marginTop: 6 }}>
                                {replyActiveId === q.id ? (
                                  <View>
                                    <TextInput
                                      style={[styles.inputBox, { height: 50 }]}
                                      placeholder="Type clinical advice..."
                                      placeholderTextColor="#94a3b8"
                                      value={replyText}
                                      onChangeText={setReplyText}
                                    />
                                    <TouchableOpacity style={styles.btnSuccess} onPress={() => handleDoctorReply(q.id)}>
                                      <Text style={styles.btnPrimaryText}>Send Advice to App</Text>
                                    </TouchableOpacity>
                                  </View>
                                ) : (
                                  <TouchableOpacity style={styles.btnSmallView} onPress={() => setReplyActiveId(q.id)}>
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

                  {/* DOCTOR: WRITE RX */}
                  {doctorTab === 'rx' && (
                    <View style={styles.card}>
                      <Text style={styles.cardHeading}>Write Prescription (Doctor Flow)</Text>
                      <Text style={styles.fieldLabel}>Target Patient CR ID</Text>
                      <TextInput
                        style={styles.inputBox}
                        placeholder="Enter patient CR ID (e.g. CR-2026-8801)"
                        placeholderTextColor="#94a3b8"
                        value={docTargetCR}
                        onChangeText={setDocTargetCR}
                      />
                      <Text style={styles.fieldLabel}>Medicines & Schedule</Text>
                      <TextInput
                        style={[styles.inputBox, { height: 80, textAlignVertical: 'top' }]}
                        multiline
                        placeholder="e.g. Tab Ondansetron 8mg (twice daily)"
                        placeholderTextColor="#94a3b8"
                        value={docMeds}
                        onChangeText={setDocMeds}
                      />
                      <Text style={styles.fieldLabel}>Clinical Advice / Precautions</Text>
                      <TextInput
                        style={styles.inputBox}
                        placeholder="e.g. Visit emergency if fever occurs."
                        placeholderTextColor="#94a3b8"
                        value={docAdvice}
                        onChangeText={setDocAdvice}
                      />
                      <TouchableOpacity style={styles.btnPrimary} onPress={handleDoctorSubmitRx}>
                        <Text style={styles.btnPrimaryText}>Publish Prescription to Patient App</Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  {/* DOCTOR: SET FOLLOW-UP */}
                  {doctorTab === 'followup' && (
                    <View style={styles.card}>
                      <Text style={styles.cardHeading}>Set Follow-up Reminder</Text>
                      <Text style={styles.fieldLabel}>Target Patient CR ID</Text>
                      <TextInput
                        style={styles.inputBox}
                        placeholder="Enter Patient CR ID"
                        placeholderTextColor="#94a3b8"
                        value={docTargetCR}
                        onChangeText={setDocTargetCR}
                      />
                      <Text style={styles.fieldLabel}>Review Date (YYYY-MM-DD)</Text>
                      <TextInput
                        style={styles.inputBox}
                        value={docFollowupDate}
                        onChangeText={setDocFollowupDate}
                      />
                      <Text style={styles.fieldLabel}>Review Purpose / Instructions</Text>
                      <TextInput
                        style={styles.inputBox}
                        placeholder="e.g. Post-Chemotherapy Blood Count Review"
                        placeholderTextColor="#94a3b8"
                        value={docFollowupNote}
                        onChangeText={setDocFollowupNote}
                      />
                      <TouchableOpacity style={styles.btnSuccess} onPress={handleDoctorSubmitFollowup}>
                        <Text style={styles.btnPrimaryText}>Schedule Follow-up</Text>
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
  safeContainer: {
    flex: 1,
    backgroundColor: '#062b61'
  },
  appShell: {
    flex: 1,
    backgroundColor: '#f8fafc',
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center'
  },
  headerBar: {
    backgroundColor: '#062b61',
    paddingHorizontal: 12,
    paddingTop: Platform.OS === 'android' ? 8 : 4,
    paddingBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 3,
    borderBottomColor: '#ffc107',
    elevation: 3
  },
  headerBranding: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: 6
  },
  headerIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#ffc107',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 6
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800'
  },
  headerSubtitle: {
    color: '#cbd5e1',
    fontSize: 10
  },
  roleToggle: {
    flexDirection: 'row',
    backgroundColor: '#0b3a7e',
    borderRadius: 6,
    padding: 2
  },
  roleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 7,
    borderRadius: 4
  },
  roleBtnActive: {
    backgroundColor: '#ffc107'
  },
  roleBtnText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
    marginLeft: 3
  },
  roleBtnTextActive: {
    color: '#062b61'
  },

  navBarStrip: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    elevation: 1
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7
  },
  navItemActive: {
    borderBottomWidth: 3,
    borderBottomColor: '#062b61'
  },
  docNavItemActive: {
    backgroundColor: '#0b3a7e',
    borderRadius: 4
  },
  navText: {
    fontSize: 10,
    color: '#64748b',
    marginTop: 2,
    fontWeight: '600'
  },
  navTextActive: {
    color: '#062b61',
    fontWeight: '800'
  },

  scrollContent: {
    padding: 12,
    paddingBottom: 36
  },
  profileBadgeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
    elevation: 1,
    borderWidth: 1,
    borderColor: '#e2e8f0'
  },
  profileImgAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginRight: 8
  },
  profileName: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#1e293b'
  },
  profileMeta: {
    fontSize: 11,
    color: '#062b61',
    fontWeight: '600',
    marginTop: 1
  },
  profileEmail: {
    fontSize: 10,
    color: '#64748b'
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: '#dc3545',
    borderRadius: 5,
    marginLeft: 6
  },
  logoutText: {
    color: '#dc3545',
    fontSize: 10,
    fontWeight: '700',
    marginLeft: 2
  },

  card: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 14,
    marginBottom: 12,
    elevation: 1,
    borderWidth: 1,
    borderColor: '#e2e8f0'
  },
  cardHeading: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#062b61',
    marginBottom: 4
  },
  helperTxt: {
    fontSize: 11,
    color: '#64748b',
    marginBottom: 8,
    lineHeight: 15
  },
  emptyTxt: {
    fontSize: 11,
    color: '#94a3b8',
    fontStyle: 'italic',
    marginVertical: 6
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
    marginTop: 6,
    marginBottom: 3
  },
  inputBox: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 6,
    paddingHorizontal: 10,
    height: 38,
    backgroundColor: '#ffffff',
    fontSize: 12,
    color: '#1e293b'
  },

  pillContainer: {
    flexDirection: 'row',
    backgroundColor: '#e2e8f0',
    borderRadius: 6,
    padding: 2,
    marginBottom: 10
  },
  pillBtn: {
    flex: 1,
    paddingVertical: 7,
    alignItems: 'center',
    borderRadius: 5
  },
  pillActive: {
    backgroundColor: '#062b61'
  },
  pillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569'
  },
  pillTextActive: {
    color: '#ffffff'
  },

  photoPickerCircle: {
    width: 74,
    height: 74,
    borderRadius: 37,
    borderWidth: 1.5,
    borderColor: '#062b61',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#eff6ff',
    overflow: 'hidden'
  },
  photoPickerPreview: {
    width: 74,
    height: 74,
    borderRadius: 37
  },
  photoPickerLabel: {
    fontSize: 9,
    color: '#062b61',
    fontWeight: '700',
    marginTop: 2
  },

  deptChip: {
    padding: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
    marginBottom: 5
  },
  deptChipActive: {
    borderColor: '#062b61',
    backgroundColor: '#eff6ff'
  },
  deptChipText: {
    fontSize: 11,
    color: '#334155'
  },
  deptChipTextActive: {
    color: '#062b61',
    fontWeight: 'bold'
  },

  btnPrimary: {
    backgroundColor: '#062b61',
    borderRadius: 6,
    height: 40,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10
  },
  btnSuccess: {
    backgroundColor: '#198754',
    borderRadius: 6,
    height: 40,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10
  },
  btnPrimaryText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold'
  },

  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9'
  },
  itemTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#1e293b'
  },
  itemSub: {
    fontSize: 10,
    color: '#64748b',
    marginTop: 1
  },
  badgeSuccess: {
    color: '#198754',
    fontWeight: 'bold',
    fontSize: 10
  },

  pickerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#062b61',
    borderStyle: 'dashed',
    padding: 9,
    borderRadius: 6,
    backgroundColor: '#eff6ff',
    marginTop: 6
  },
  pickerTxt: {
    color: '#062b61',
    fontSize: 11,
    fontWeight: 'bold'
  },
  thumbPreview: {
    width: '100%',
    height: 140,
    borderRadius: 6,
    marginTop: 6,
    resizeMode: 'cover'
  },
  btnSmallView: {
    backgroundColor: '#198754',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    flexDirection: 'row',
    alignItems: 'center'
  },
  btnSmallText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: 'bold'
  },

  rxContainer: {
    backgroundColor: '#f8fafc',
    borderRadius: 6,
    padding: 9,
    marginBottom: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#062b61'
  },
  rxMedBody: {
    fontSize: 12,
    color: '#1e293b',
    lineHeight: 18
  },
  rxNotesText: {
    fontSize: 10,
    color: '#dc3545',
    marginTop: 4,
    fontWeight: '600'
  },

  followupBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#eff6ff',
    padding: 9,
    borderRadius: 6,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#bfdbfe'
  },
  queryItem: {
    backgroundColor: '#f8fafc',
    padding: 9,
    borderRadius: 6,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0'
  },
  queryPatientText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1e293b'
  },
  queryDoctorReply: {
    fontSize: 11,
    color: '#198754',
    marginTop: 3,
    fontWeight: '600',
    backgroundColor: '#d1e7dd',
    padding: 6,
    borderRadius: 4
  },
  queryPending: {
    fontSize: 10,
    color: '#b02a37',
    marginTop: 2,
    fontStyle: 'italic'
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    padding: 14
  },
  viewerModalCard: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 14,
    maxHeight: '85%'
  },
  viewerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    paddingBottom: 6
  },
  viewerTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#062b61'
  },
  viewerSub: {
    fontSize: 10,
    color: '#64748b',
    marginTop: 1
  },
  viewerFullImage: {
    width: width - 60,
    maxWidth: 480,
    height: 320,
    borderRadius: 6,
    marginTop: 8
  },

  loaderBox: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    alignSelf: 'center',
    minWidth: 180
  },
  loaderTxt: {
    marginTop: 8,
    fontSize: 11,
    fontWeight: '600',
    color: '#333'
  }
});
