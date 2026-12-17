import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { colors } from '../styles/theme';

export default function AppointmentsScreen() {
  const [date, setDate] = useState('2026-10-30');
  const [unit, setUnit] = useState('Surgical Oncology Unit-1');
  const [reason, setReason] = useState('');

  const handleBooking = () => {
    if (!reason.trim()) {
      Alert.alert('Required', 'Please mention visit symptoms or reason');
      return;
    }
    Alert.alert('Booking Confirmed', `Requested appointment on ${date} for ${unit}. Status: Pending Confirmation.`);
    setReason('');
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Book OPD Consultation</Text>
      <Text style={styles.label}>Select Department / Unit</Text>
      <TextInput style={styles.input} value={unit} onChangeText={setUnit} />

      <Text style={styles.label}>Preferred Date (YYYY-MM-DD)</Text>
      <TextInput style={styles.input} value={date} onChangeText={setDate} />

      <Text style={styles.label}>Reason / Symptoms</Text>
      <TextInput
        style={[styles.input, { height: 100, textAlignVertical: 'top' }]}
        placeholder="e.g. Follow-up after cycle 3 chemotherapy, pain in back"
        multiline
        value={reason}
        onChangeText={setReason}
      />

      <TouchableOpacity style={styles.btn} onPress={handleBooking}>
        <Text style={styles.btnText}>Submit Request</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: colors.background },
  title: { fontSize: 18, fontWeight: 'bold', marginBottom: 16, color: colors.textPrimary },
  label: { fontSize: 14, fontWeight: '600', marginBottom: 6, color: colors.textPrimary },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 12, marginBottom: 16 },
  btn: { backgroundColor: colors.primary, padding: 15, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 }
});
