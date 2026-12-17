import React from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { colors } from '../styles/theme';

const prescriptions = [
  {
    id: '1',
    doctor: 'Dr. P. K. Rai (Consultant Oncologist)',
    date: '10 Oct 2026',
    medicines: [
      { name: 'Ondansetron 8mg', dose: '1 tablet 30 min before food', duration: '5 days' },
      { name: 'Dexamethasone 4mg', dose: '1 tablet twice a day', duration: '3 days' },
      { name: 'Paracetamol 650mg', dose: 'SOS for fever > 100°F', duration: 'As needed' }
    ],
    notes: 'Maintain strict oral hygiene. Review in OPD after 14 days.'
  }
];

export default function PrescriptionsScreen() {
  return (
    <View style={styles.container}>
      <FlatList
        data={prescriptions}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.header}>
              <Text style={styles.doctorName}>{item.doctor}</Text>
              <Text style={styles.date}>{item.date}</Text>
            </View>
            <View style={styles.divider} />
            <Text style={styles.sectionTitle}>Prescribed Medicines:</Text>
            {item.medicines.map((m, idx) => (
              <View key={idx} style={styles.medRow}>
                <Text style={styles.medName}>• {m.name}</Text>
                <Text style={styles.medDose}>{m.dose} ({m.duration})</Text>
              </View>
            ))}
            <View style={styles.divider} />
            <Text style={styles.notes}><Text style={{ fontWeight: 'bold' }}>Doctor Notes: </Text>{item.notes}</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 16 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16, elevation: 2 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  doctorName: { fontWeight: 'bold', fontSize: 14, color: colors.primary, flex: 1 },
  date: { color: colors.textSecondary, fontSize: 12 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 10 },
  sectionTitle: { fontWeight: '600', marginBottom: 8, color: colors.textPrimary },
  medRow: { marginBottom: 6 },
  medName: { fontWeight: '600', color: colors.textPrimary },
  medDose: { color: colors.textSecondary, fontSize: 13, marginLeft: 10 },
  notes: { color: colors.danger, fontSize: 13, fontStyle: 'italic' }
});
