import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../styles/theme';

export default function HomeScreen({ navigation }) {
  return (
    <ScrollView style={styles.container}>
      <View style={styles.reminderCard}>
        <View style={styles.reminderHeader}>
          <Ionicons name="notifications-circle" size={26} color="#fff" />
          <Text style={styles.reminderTitle}>Next Follow-up Reminder</Text>
        </View>
        <Text style={styles.reminderDate}>Date: 28 October, 2026</Text>
        <Text style={styles.reminderSub}>Department of Radiation Oncology, KGMU</Text>
      </View>

      <Text style={styles.sectionHeader}>Quick Actions</Text>
      <View style={styles.grid}>
        <TouchableOpacity style={styles.gridBtn} onPress={() => navigation.navigate('Appointments')}>
          <Ionicons name="calendar" size={30} color={colors.primary} />
          <Text style={styles.gridBtnText}>Book OPD</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.gridBtn} onPress={() => navigation.navigate('Reports')}>
          <Ionicons name="cloud-upload" size={30} color={colors.primary} />
          <Text style={styles.gridBtnText}>Upload Report</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.gridBtn} onPress={() => navigation.navigate('Rx')}>
          <Ionicons name="document-text" size={30} color={colors.primary} />
          <Text style={styles.gridBtnText}>View Rx</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.gridBtn} onPress={() => navigation.navigate('History')}>
          <Ionicons name="time" size={30} color={colors.primary} />
          <Text style={styles.gridBtnText}>History</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>KGMU OPD Instructions</Text>
        <Text style={styles.infoText}>• Follow-up timings: 9:00 AM - 1:00 PM</Text>
        <Text style={styles.infoText}>• Keep previous biopsy & CT scan reports handy</Text>
        <Text style={styles.infoText}>• Masks compulsory in chemotherapy wards</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 16 },
  reminderCard: { backgroundColor: colors.danger, borderRadius: 12, padding: 16, marginBottom: 20 },
  reminderHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  reminderTitle: { color: '#fff', fontSize: 16, fontWeight: 'bold', marginLeft: 8 },
  reminderDate: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  reminderSub: { color: '#fff', opacity: 0.9, marginTop: 4 },
  sectionHeader: { fontSize: 16, fontWeight: 'bold', color: colors.textPrimary, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 20 },
  gridBtn: { width: '48%', backgroundColor: '#fff', padding: 20, borderRadius: 12, alignItems: 'center', marginBottom: 14, elevation: 2 },
  gridBtnText: { marginTop: 8, fontWeight: '600', color: colors.textPrimary },
  infoCard: { backgroundColor: '#fff', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: colors.border },
  infoTitle: { fontWeight: 'bold', marginBottom: 8, color: colors.primary },
  infoText: { color: colors.textSecondary, marginBottom: 4 }
});
