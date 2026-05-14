import React from 'react';
import {
  View, Text, StyleSheet, Modal, TouchableOpacity,
  Linking, Image, Dimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

const UpdateModal = ({ visible, latestVersion, downloadUrl, releaseNotes }) => {
  const handleUpdate = () => {
    if (downloadUrl) {
      Linking.openURL(downloadUrl);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.content}>
          <View style={styles.header}>
            <View style={styles.iconCircle}>
              <Ionicons name="rocket" size={32} color="#4f46e5" />
            </View>
          </View>

          <View style={styles.body}>
            <Text style={styles.title}>Update Available! 🚀</Text>
            <Text style={styles.subtitle}>A newer version ({latestVersion}) of the app is ready for you.</Text>
            
            {releaseNotes ? (
              <View style={styles.notesBox}>
                <Text style={styles.notesTitle}>What's New:</Text>
                <Text style={styles.notesText}>{releaseNotes}</Text>
              </View>
            ) : (
              <Text style={styles.infoText}>We've made some improvements and fixed bugs to give you a better experience.</Text>
            )}

            <TouchableOpacity style={styles.updateBtn} onPress={handleUpdate}>
              <Text style={styles.updateBtnText}>Update Now</Text>
              <Ionicons name="arrow-forward" size={18} color="#fff" />
            </TouchableOpacity>

            <Text style={styles.footerText}>
              Download and install the latest APK to continue using the workspace.
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center', alignItems: 'center',
  },
  content: {
    width: width * 0.85, backgroundColor: '#fff',
    borderRadius: 32, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3, shadowRadius: 20, elevation: 15,
  },
  header: {
    height: 100, backgroundColor: '#4f46e5',
    justifyContent: 'center', alignItems: 'center',
  },
  iconCircle: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: '#fff', justifyContent: 'center',
    alignItems: 'center',
  },
  body: { padding: 24, alignItems: 'center' },
  title: { fontSize: 22, fontWeight: '900', color: '#1e293b', marginBottom: 10 },
  subtitle: { fontSize: 14, color: '#64748b', textAlign: 'center', lineHeight: 20, marginBottom: 20 },
  notesBox: {
    width: '100%', backgroundColor: '#f8fafc',
    borderRadius: 16, padding: 16, marginBottom: 20,
    borderWidth: 1, borderColor: '#e2e8f0',
  },
  notesTitle: { fontSize: 12, fontWeight: '800', color: '#1e293b', marginBottom: 6, textTransform: 'uppercase' },
  notesText: { fontSize: 13, color: '#475569', lineHeight: 18 },
  infoText: { fontSize: 13, color: '#64748b', textAlign: 'center', marginBottom: 24, fontStyle: 'italic' },
  updateBtn: {
    width: '100%', height: 56, backgroundColor: '#4f46e5',
    borderRadius: 16, flexDirection: 'row', justifyContent: 'center',
    alignItems: 'center', gap: 10,
    shadowColor: '#4f46e5', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 5,
  },
  updateBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  footerText: { fontSize: 11, color: '#94a3b8', textAlign: 'center', marginTop: 16 },
});

export default UpdateModal;
