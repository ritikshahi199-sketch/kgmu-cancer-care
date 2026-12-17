import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../styles/theme';

export default function ProfileScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Ionicons name="person-circle" size={80} color={colors.primary} style={{ alignSelf: 'center' }} />
        <Text style={styles.name}>Ramesh Kumar</Text>
        <Text style={styles.sub}>CR No: KGMU-ONCO-2026-9041</Text>
        
        <View style={styles.divider} />
        <Text style={styles.detailRow}><Text style={styles.bold}>Age / Gender:</Text> 52 / Male</Text>
        <Text style={styles.detailRow}><Text style={styles.bold}>Attending Unit:</Text> Surgical Oncology, Ward 4</Text>
        <Text style={styles.detailRow}><Text style={styles.bold}>Contact:</Text> +91 98765 43210</Text>
        <Text style={styles.detailRow}><Text style={styles.bold}>Caregiver:</Text> Suresh (Son)</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 16 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 20, elevation: 2 },
  name: { fontSize: 20, fontWeight: 'bold', textAlign: 'center', marginTop: 10, color: colors.textPrimary },
  sub: { textAlign: 'center', color: colors.textSecondary, marginBottom: 15 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 14 },
  detailRow: { fontSize: 14, color: colors.textPrimary, marginBottom: 10 },
  bold: { fontWeight: 'bold' }
});
