import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../styles/theme';

export default function ReportsScreen() {
  const [reports, setReports] = useState([
    { id: '1', name: 'Histopathology_Biopsy_KGMU.pdf', date: '2026-09-12' },
    { id: '2', name: 'Contrast_CT_Thorax.pdf', date: '2026-10-01' },
  ]);

  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const file = result.assets[0];
        setReports([{ id: Date.now().toString(), name: file.name, date: 'Just now' }, ...reports]);
        Alert.alert('Uploaded', `${file.name} saved successfully.`);
      }
    } catch (err) {
      Alert.alert('Error', 'Could not pick file');
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.uploadBtn} onPress={handlePickDocument}>
        <Ionicons name="cloud-upload-outline" size={24} color="#fff" />
        <Text style={styles.uploadBtnText}>Upload New Report (PDF / Image)</Text>
      </TouchableOpacity>

      <Text style={styles.subHeader}>Uploaded Diagnostic Files</Text>
      <FlatList
        data={reports}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.reportItem}>
            <Ionicons name="document-text" size={32} color={colors.primary} />
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text style={styles.reportTitle} numberOfLines={1}>{item.name}</Text>
              <Text style={styles.reportDate}>Uploaded: {item.date}</Text>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 16 },
  uploadBtn: { backgroundColor: colors.primary, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', padding: 14, borderRadius: 8, marginBottom: 20 },
  uploadBtnText: { color: '#fff', fontWeight: 'bold', marginLeft: 8 },
  subHeader: { fontSize: 16, fontWeight: 'bold', marginBottom: 12, color: colors.textPrimary },
  reportItem: { backgroundColor: '#fff', padding: 14, borderRadius: 8, flexDirection: 'row', alignItems: 'center', marginBottom: 10, elevation: 1 },
  reportTitle: { fontWeight: '600', color: colors.textPrimary },
  reportDate: { color: colors.textSecondary, fontSize: 12, marginTop: 4 }
});
