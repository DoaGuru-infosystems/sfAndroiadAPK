import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, RefreshControl, Modal, TextInput,
  ScrollView, KeyboardAvoidingView, Platform, Alert
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { leaveService } from '../../services/api';
import moment from 'moment';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';

const LEAVE_TYPES = ['Sick Leave', 'Casual Leave', 'Paid Leave', 'Other'];
const DURATIONS  = [{ label: 'Full Day', value: 'fullday' }, { label: 'Half Day', value: 'halfday' }];
const STATUS_COLORS = {
  pending:  { bg: '#fffbeb', text: '#d97706' },
  approved: { bg: '#ecfdf5', text: '#059669' },
  rejected: { bg: '#fef2f2', text: '#dc2626' },
};

const LeaveReportScreen = () => {
  const { user } = useAuth();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear]   = useState(now.getFullYear());
  const [leaves, setLeaves]         = useState([]);
  const [loading, setLoading]       = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [applyModal, setApplyModal] = useState(false);
  const [pickerDate, setPickerDate] = useState(moment().format('YYYY-MM-DD'));
  const [selectedDates, setSelectedDates] = useState([]);
  const [leaveType, setLeaveType]   = useState('');
  const [duration, setDuration]     = useState('');
  const [leaveReason, setLeaveReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchLeaves = async () => {
    setLoading(true);
    try {
      const res = await leaveService.getMonthlyLeaves(user.id, month, year);
      setLeaves(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      console.error('Leave fetch:', e?.response?.data || e.message);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchLeaves(); }, [month, year]);

  const onRefresh = async () => { setRefreshing(true); await fetchLeaves(); setRefreshing(false); };

  const handleMonthChange = (offset) => {
    const d = new Date(year, month - 1 + offset);
    setMonth(d.getMonth() + 1); setYear(d.getFullYear());
  };

  const changePicker = (days) => {
    const nd = moment(pickerDate).add(days, 'days');
    setPickerDate(nd.format('YYYY-MM-DD'));
  };

  const addDate = () => {
    if (selectedDates.includes(pickerDate)) {
      Toast.show({ type: 'info', text1: 'Already added' }); return;
    }
    setSelectedDates(prev => [...prev, pickerDate].sort());
  };

  const removeDate = (d) => setSelectedDates(prev => prev.filter(x => x !== d));

  const resetModal = () => {
    setSelectedDates([]); setLeaveType(''); setDuration('');
    setLeaveReason(''); setPickerDate(moment().format('YYYY-MM-DD'));
  };

  const submitLeave = async () => {
    if (selectedDates.length === 0) { Alert.alert('No Dates', 'Add at least one date.'); return; }
    if (!leaveType) { Alert.alert('Required', 'Select leave type.'); return; }
    if (!duration)  { Alert.alert('Required', 'Select duration.'); return; }
    if (!leaveReason.trim()) { Alert.alert('Required', 'Enter a reason.'); return; }
    setSubmitting(true);
    try {
      await Promise.all(selectedDates.map(date =>
        leaveService.applyForLeave({
          user_id: user.id,
          leave_date: moment(date).format('DD-MM-YYYY'),
          leave_type: leaveType,
          leave_duration: duration,
          leave_reason: leaveReason.trim(),
        })
      ));
      Toast.show({ type: 'success', text1: 'Leave Applied ✅', text2: `${selectedDates.length} date(s) submitted.` });
      setApplyModal(false); resetModal(); fetchLeaves();
    } catch (e) {
      Alert.alert('Error', e?.response?.data?.message || 'Failed to submit.');
    } finally { setSubmitting(false); }
  };

  const renderLeave = ({ item }) => {
    const key = (item.leave_status || 'pending').toLowerCase();
    const c = STATUS_COLORS[key] || STATUS_COLORS.pending;
    return (
      <View style={styles.card}>
        <View style={styles.datePill}>
          <Text style={styles.dateDay}>{moment(item.leave_date, ['DD-MM-YYYY','YYYY-MM-DD']).format('DD')}</Text>
          <Text style={styles.dateMon}>{moment(item.leave_date, ['DD-MM-YYYY','YYYY-MM-DD']).format('MMM')}</Text>
        </View>
        <View style={styles.cardBody}>
          <Text style={styles.leaveTypeText}>{item.leave_type}</Text>
          <Text style={styles.leaveReason} numberOfLines={2}>{item.leave_reason}</Text>
          <View style={styles.durationRow}>
            <Ionicons name="time-outline" size={10} color="#94a3b8" />
            <Text style={styles.durationText}>{item.leave_duration || 'Full Day'}</Text>
          </View>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: c.bg }]}>
          <Text style={[styles.statusText, { color: c.text }]}>{(item.leave_status || 'PENDING').toUpperCase()}</Text>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <View style={styles.topLeft}>
          <Ionicons name="leaf-outline" size={20} color="#7c3aed" />
          <Text style={styles.topTitle}>Leave Records</Text>
        </View>
        <TouchableOpacity style={styles.applyBtn} onPress={() => setApplyModal(true)}>
          <Ionicons name="add-circle-outline" size={16} color="#fff" />
          <Text style={styles.applyText}>Apply Leave</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={leaves}
        keyExtractor={(_, i) => i.toString()}
        renderItem={renderLeave}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#7c3aed" />}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.monthNav}>
            <TouchableOpacity style={styles.navBtn} onPress={() => handleMonthChange(-1)}>
              <Ionicons name="chevron-back-outline" size={18} color="#4f46e5" />
            </TouchableOpacity>
            <Text style={styles.monthLabel}>
              {new Date(year, month - 1).toLocaleString('default', { month: 'long', year: 'numeric' })}
            </Text>
            <TouchableOpacity style={styles.navBtn} onPress={() => handleMonthChange(1)}>
              <Ionicons name="chevron-forward-outline" size={18} color="#4f46e5" />
            </TouchableOpacity>
          </View>
        }
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyBox}>
              <Ionicons name="leaf-outline" size={54} color="#e9d5ff" />
              <Text style={styles.emptyTitle}>No Leaves This Month</Text>
              <Text style={styles.emptySub}>Tap "Apply Leave" to request time off.</Text>
            </View>
          ) : <ActivityIndicator style={{ marginTop: 60 }} size="large" color="#7c3aed" />
        }
      />

      {/* Apply Leave Modal */}
      <Modal visible={applyModal} transparent animationType="slide"
        onRequestClose={() => { setApplyModal(false); resetModal(); }}>
        <View style={styles.overlay}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.sheet}>
            <View style={styles.handle} />
            <View style={styles.sheetHead}>
              <Text style={styles.sheetTitle}>🌴 Apply for Leave</Text>
              <TouchableOpacity onPress={() => { setApplyModal(false); resetModal(); }}>
                <Ionicons name="close" size={22} color="#64748b" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.sheetBody} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <Text style={styles.label}>Select Date</Text>
              <View style={styles.pickerRow}>
                <TouchableOpacity style={styles.arrowBtn} onPress={() => changePicker(-1)}>
                  <Ionicons name="chevron-back-outline" size={20} color="#4f46e5" />
                </TouchableOpacity>
                <Text style={styles.pickerDateText}>{moment(pickerDate).format('DD MMM YYYY')}</Text>
                <TouchableOpacity style={styles.arrowBtn} onPress={() => changePicker(1)}>
                  <Ionicons name="chevron-forward-outline" size={20} color="#4f46e5" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.addBtn} onPress={addDate}>
                  <Ionicons name="add" size={18} color="#fff" />
                  <Text style={styles.addBtnText}>Add</Text>
                </TouchableOpacity>
              </View>

              {selectedDates.length > 0 && (
                <View style={styles.chips}>
                  {selectedDates.map(d => (
                    <TouchableOpacity key={d} style={styles.chip} onPress={() => removeDate(d)}>
                      <Text style={styles.chipText}>{moment(d).format('DD MMM')}</Text>
                      <Ionicons name="close-circle" size={14} color="#7c3aed" />
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              <Text style={styles.label}>Leave Type *</Text>
              <View style={styles.opts}>
                {LEAVE_TYPES.map(t => (
                  <TouchableOpacity key={t} style={[styles.opt, leaveType === t && styles.optActive]} onPress={() => setLeaveType(t)}>
                    <Text style={[styles.optText, leaveType === t && styles.optTextActive]}>{t}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Duration *</Text>
              <View style={styles.opts}>
                {DURATIONS.map(d => (
                  <TouchableOpacity key={d.value} style={[styles.opt, duration === d.value && styles.optActive]} onPress={() => setDuration(d.value)}>
                    <Text style={[styles.optText, duration === d.value && styles.optTextActive]}>{d.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Reason *</Text>
              <TextInput
                style={[styles.input, { height: 90 }]}
                value={leaveReason}
                onChangeText={setLeaveReason}
                placeholder="Enter reason for leave..."
                placeholderTextColor="#94a3b8"
                multiline
                textAlignVertical="top"
              />
              <View style={{ height: 20 }} />
            </ScrollView>

            <View style={styles.sheetFoot}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => { setApplyModal(false); resetModal(); }}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.submitBtn} onPress={submitLeave} disabled={submitting}>
                {submitting ? <ActivityIndicator color="#fff" /> : (
                  <>
                    <Ionicons name="send-outline" size={16} color="#fff" />
                    <Text style={styles.submitText}>Submit{selectedDates.length > 0 ? ` (${selectedDates.length})` : ''}</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#f1f5f9' },
  topLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  topTitle: { fontSize: 17, fontWeight: '800', color: '#1e293b' },
  applyBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#7c3aed', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  applyText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  listContent: { paddingBottom: 30 },
  monthNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 14, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#f1f5f9', marginBottom: 12 },
  navBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#f3e8ff', justifyContent: 'center', alignItems: 'center' },
  monthLabel: { fontSize: 15, fontWeight: '800', color: '#1e293b' },
  card: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginBottom: 12, backgroundColor: '#fff', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#e2e8f0', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  datePill: { width: 44, height: 52, borderRadius: 12, backgroundColor: '#f3e8ff', alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  dateDay: { fontSize: 18, fontWeight: '900', color: '#7c3aed' },
  dateMon: { fontSize: 9, fontWeight: '800', color: '#7c3aed', textTransform: 'uppercase' },
  cardBody: { flex: 1 },
  leaveTypeText: { fontSize: 13, fontWeight: '800', color: '#1e293b', marginBottom: 3 },
  leaveReason: { fontSize: 12, color: '#64748b', marginBottom: 5 },
  durationRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  durationText: { fontSize: 11, color: '#94a3b8', fontWeight: '600' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, marginLeft: 10 },
  statusText: { fontSize: 9, fontWeight: '800', textTransform: 'uppercase' },
  emptyBox: { alignItems: 'center', paddingTop: 80 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: '#94a3b8', marginTop: 14 },
  emptySub: { fontSize: 13, color: '#cbd5e1', marginTop: 6, textAlign: 'center', paddingHorizontal: 40 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: '90%' },
  handle: { width: 40, height: 4, backgroundColor: '#e2e8f0', borderRadius: 2, alignSelf: 'center', marginTop: 12 },
  sheetHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 16, borderBottomWidth: 1, borderColor: '#f1f5f9' },
  sheetTitle: { fontSize: 17, fontWeight: '800', color: '#1e293b' },
  sheetBody: { paddingHorizontal: 24, paddingTop: 20 },
  label: { fontSize: 11, fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 },
  pickerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14, backgroundColor: '#f8fafc', borderRadius: 14, padding: 10, gap: 8, borderWidth: 1, borderColor: '#e2e8f0' },
  arrowBtn: { width: 34, height: 34, borderRadius: 8, backgroundColor: '#eef2ff', justifyContent: 'center', alignItems: 'center' },
  pickerDateText: { flex: 1, textAlign: 'center', fontSize: 14, fontWeight: '800', color: '#1e293b' },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#7c3aed', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  addBtnText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#f3e8ff', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20 },
  chipText: { fontSize: 12, fontWeight: '700', color: '#7c3aed' },
  opts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  opt: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, backgroundColor: '#f1f5f9', borderWidth: 1.5, borderColor: '#e2e8f0' },
  optActive: { backgroundColor: '#7c3aed', borderColor: '#7c3aed' },
  optText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  optTextActive: { color: '#fff' },
  input: { backgroundColor: '#f8fafc', borderWidth: 1.5, borderColor: '#e2e8f0', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: '#1e293b', textAlignVertical: 'top' },
  sheetFoot: { flexDirection: 'row', paddingHorizontal: 24, paddingVertical: 20, paddingBottom: Platform.OS === 'ios' ? 34 : 20, gap: 12, borderTopWidth: 1, borderColor: '#f1f5f9' },
  cancelBtn: { flex: 1, height: 50, justifyContent: 'center', alignItems: 'center', borderRadius: 12, backgroundColor: '#f1f5f9' },
  cancelText: { color: '#64748b', fontWeight: '700', fontSize: 14 },
  submitBtn: { flex: 2, flexDirection: 'row', height: 50, justifyContent: 'center', alignItems: 'center', borderRadius: 12, backgroundColor: '#7c3aed', gap: 8 },
  submitText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});

export default LeaveReportScreen;
