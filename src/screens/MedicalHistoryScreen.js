import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { colors } from '../styles/theme';

export default function MedicalHistoryScreen() {
  const [cancerType, setCancerType] = useState('Breast Carcinoma (Stage IIB)');
  const [surgeryHistory, setSurgeryHistory] = useState('Lumpectomy performed on 14 Aug 2026');
  const [comorbidities, setComorbidities] = useState('Hypertension, Non-diabetic');
  const [allergies, setAllergies] = useState('Sulfa drugs');

  const handleSave = () => {
    Alert.alert('Saved', 'Medical history record updated successfully.');
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.header}>Patient Clinical Profile</Text>
      <Text style={styles.label}>Diagnosis & Stage</Text>
      <TextInput style={styles.input} value={cancerType} onChangeText={setCancerType} />

      <Text style={styles.label}>Surgical History</Text>
      <TextInput style={styles.input} value={surgeryHistory} onChangeText={setSurgeryHistory} multiline />

      <Text style={styles.label}>Comorbidities (BP / Diabetes etc.)</Text>
      <TextInput style={styles.input} value={comorbidities} onChangeText={setComorbidities} />

      <Text style={styles.label}>Known Drug Allergies</Text>
      <TextInput style={styles.input} value={allergies} onChangeText={setAllergies} />

      <TouchableOpacity style={styles.btn} onPress={handleSave}>
        <Text style={styles.btnText}>Update History Record</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 16 },
  header: { fontSize: 18, fontWeight: 'bold', marginBottom: 16, color: colors.textPrimary },
  label: { fontSize: 13, fontWeight: '600', color: colors.textPrimary, marginBottom: 6 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 12, marginBottom: 14 },
  btn: { backgroundColor: colors.primary, padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  btnText: { color: '#fff', fontWeight: 'bold' }
});
