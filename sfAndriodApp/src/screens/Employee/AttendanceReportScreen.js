import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, RefreshControl, Alert, Modal,
  TextInput, ScrollView, Image, KeyboardAvoidingView, Platform
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { attendanceService, leaveService } from '../../services/api';
import moment from 'moment';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';

const API_BASE = 'https://sf.doaguru.com/';

const STATUS_COLORS = {
  full:    { bg: '#ecfdf5', text: '#059669', label: 'Present' },
  half:    { bg: '#ecfeff', text: '#0891b2', label: 'Half Day' },
  absent:  { bg: '#fef2f2', text: '#dc2626', label: 'Absent' },
  sunday:  { bg: '#eff6ff', text: '#2563eb', label: 'Sunday' },
  holiday: { bg: '#fffbeb', text: '#d97706', label: 'Holiday' },
  leave:   { bg: '#f5f3ff', text: '#7c3aed', label: 'Leave' },
  future:  { bg: '#f8fafc', text: '#94a3b8', label: '—' },
};

const AttendanceReportScreen = () => {
  const { user } = useAuth();

  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const [attendData, setAttendData] = useState([]);
  const [holidays, setHolidays] = useState([]);
  const [leavesData, setLeavesData] = useState([]);
  const [requestData, setRequestData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Backdate request modal
  const [bdModal, setBdModal] = useState(false);
  const [bdDate, setBdDate] = useState(moment().format('YYYY-MM-DD'));
  const [bdReason, setBdReason] = useState('');
  const [bdLoading, setBdLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [attRes, holRes, leaveRes] = await Promise.all([
        attendanceService.getMonthlyAttendance(user.id, month, year),
        leaveService.getHolidaysByMonthYear(month, year),
        leaveService.getMonthlyLeaves(user.id, month, year),
      ]);
      setAttendData(Array.isArray(attRes.data) ? attRes.data : []);
      setHolidays(holRes.data?.data || holRes.data || []);
      setLeavesData(Array.isArray(leaveRes.data) ? leaveRes.data : []);
    } catch (e) {
      console.error('Attendance fetch error:', e?.response?.data || e.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchBackdateRequests = async () => {
    try {
      const res = await attendanceService.getBackdateRequests(user.id);
      setRequestData(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      console.error('Backdate fetch error:', e?.response?.data || e.message);
    }
  };

  useEffect(() => { fetchData(); }, [month, year]);
  useEffect(() => { fetchBackdateRequests(); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchData(), fetchBackdateRequests()]);
    setRefreshing(false);
  };

  const handleMonthChange = (offset) => {
    const d = new Date(year, month - 1 + offset);
    setMonth(d.getMonth() + 1);
    setYear(d.getFullYear());
  };

  const calendarData = useMemo(() => {
    const daysInMonth = new Date(year, month, 0).getDate();
    const today = new Date(); today.setHours(0, 0, 0, 0);

    const attendMap = {};
    attendData.forEach(r => {
      const key = moment(r.attend_date, ['DD-MM-YYYY', 'YYYY-MM-DD']).format('YYYY-MM-DD');
      attendMap[key] = r;
    });
    const holidayMap = {};
    holidays.forEach(h => {
      const key = moment(h.holiday_date, ['DD-MM-YYYY', 'YYYY-MM-DD']).format('YYYY-MM-DD');
      holidayMap[key] = h;
    });
    const leaveMap = {};
    leavesData.forEach(l => {
      if (l.leave_status === 'approved') {
        const key = moment(l.leave_date, ['DD-MM-YYYY', 'YYYY-MM-DD']).format('YYYY-MM-DD');
        leaveMap[key] = l;
      }
    });

    const days = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const dateObj = new Date(year, month - 1, d);
      const dateStr = moment(dateObj).format('YYYY-MM-DD');
      const isSunday = dateObj.getDay() === 0;
      const attend = attendMap[dateStr];
      const holiday = holidayMap[dateStr];
      const leave = leaveMap[dateStr];

      let status = 'future';
      if (dateObj <= today) {
        if (isSunday) status = 'sunday';
        else if (holiday) status = 'holiday';
        else if (leave) status = 'leave';
        else if (attend?.login_time) status = attend.day_status === 'half' ? 'half' : 'full';
        else status = 'absent';
      }
      days.push({ day: d, dateStr, isSunday, isFuture: dateObj > today, attend, holiday, leave, status });
    }
    return days;
  }, [attendData, holidays, leavesData, month, year]);

  const stats = useMemo(() => ({
    present: calendarData.filter(d => d.status === 'full' || d.status === 'half').length,
    absent:  calendarData.filter(d => d.status === 'absent').length,
    sunday:  calendarData.filter(d => d.status === 'sunday').length,
    holiday: calendarData.filter(d => d.status === 'holiday').length,
    leave:   calendarData.filter(d => d.status === 'leave').length,
  }), [calendarData]);

  const submitBackdateRequest = async () => {
    if (!bdDate || !bdReason.trim()) {
      Alert.alert('Required', 'Please enter both date and reason.');
      return;
    }
    setBdLoading(true);
    try {
      await attendanceService.submitBackdateRequest({
        user_id: user.id,
        request_date: bdDate,
        abr_reason: bdReason.trim(),
      });
      Toast.show({ type: 'success', text1: 'Request Submitted ✅' });
      setBdModal(false);
      setBdDate(moment().format('YYYY-MM-DD'));
      setBdReason('');
      fetchBackdateRequests();
    } catch (e) {
      Alert.alert('Error', e?.response?.data?.message || 'Failed to submit request.');
    } finally {
      setBdLoading(false);
    }
  };

  const deleteRequest = (id) => {
    Alert.alert('Delete Request', 'Are you sure you want to delete this request?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          try {
            await attendanceService.deleteBackdateRequest(id);
            Toast.show({ type: 'success', text1: 'Request Deleted' });
            fetchBackdateRequests();
          } catch {
            Toast.show({ type: 'error', text1: 'Error', text2: 'Failed to delete.' });
          }
        },
      },
    ]);
  };

  const renderDay = ({ item }) => {
    const cfg = STATUS_COLORS[item.status] || STATUS_COLORS.future;
    return (
      <View style={styles.dayRow}>
        {/* Date */}
        <View style={styles.dayDateCol}>
          <Text style={styles.dayNum}>{item.day}</Text>
          <Text style={styles.dayName}>{moment(item.dateStr).format('ddd')}</Text>
        </View>

        {/* Check-in */}
        <View style={styles.dayTimeCol}>
          {item.attend?.login_time ? (
            <>
              {item.attend.login_selfie_url ? (
                <Image
                  source={{ uri: `${API_BASE}${item.attend.login_selfie_url}` }}
                  style={styles.selfie}
                  resizeMode="cover"
                />
              ) : null}
              <Text style={styles.timeText}>
                {item.attend.login_time.slice(0, 5)}
              </Text>
            </>
          ) : <Text style={styles.noData}>—</Text>}
        </View>

        {/* Check-out */}
        <View style={styles.dayTimeCol}>
          {item.attend?.logout_time ? (
            <>
              {item.attend.logout_selfie_url ? (
                <Image
                  source={{ uri: `${API_BASE}${item.attend.logout_selfie_url}` }}
                  style={styles.selfie}
                  resizeMode="cover"
                />
              ) : null}
              <Text style={styles.timeText}>
                {item.attend.logout_time.slice(0, 5)}
              </Text>
            </>
          ) : <Text style={styles.noData}>—</Text>}
        </View>

        {/* Work mins */}
        <View style={styles.dayMinsCol}>
          <Text style={styles.minsText}>
            {item.attend?.work_minutes ? `${item.attend.work_minutes}m` : '—'}
          </Text>
        </View>

        {/* Status badge */}
        <View style={[styles.statusBadge, { backgroundColor: cfg.bg }]}>
          <Text style={[styles.statusText, { color: cfg.text }]}>{cfg.label}</Text>
        </View>
      </View>
    );
  };

  const ListHeader = () => (
    <>
      {/* Month Navigator */}
      <View style={styles.monthNav}>
        <TouchableOpacity style={styles.navBtn} onPress={() => handleMonthChange(-1)}>
          <Ionicons name="chevron-back-outline" size={18} color="#4f46e5" />
        </TouchableOpacity>
        <Text style={styles.monthLabel}>
          {new Date(year, month - 1).toLocaleString('default', { month: 'long', year: 'numeric' })}
        </Text>
        <TouchableOpacity
          style={styles.navBtn}
          onPress={() => handleMonthChange(1)}
          disabled={month === now.getMonth() + 1 && year === now.getFullYear()}
        >
          <Ionicons
            name="chevron-forward-outline" size={18}
            color={(month === now.getMonth() + 1 && year === now.getFullYear()) ? '#cbd5e1' : '#4f46e5'}
          />
        </TouchableOpacity>
      </View>

      {/* Stats Row */}
      <View style={styles.statsRow}>
        {[
          { label: 'Present', val: stats.present, color: '#059669', bg: '#ecfdf5' },
          { label: 'Absent',  val: stats.absent,  color: '#dc2626', bg: '#fef2f2' },
          { label: 'Sunday',  val: stats.sunday,  color: '#2563eb', bg: '#eff6ff' },
          { label: 'Holiday', val: stats.holiday, color: '#d97706', bg: '#fffbeb' },
          { label: 'Leave',   val: stats.leave,   color: '#7c3aed', bg: '#f5f3ff' },
        ].map((s, i) => (
          <View key={i} style={[styles.statCard, { backgroundColor: s.bg }]}>
            <Text style={[styles.statVal, { color: s.color }]}>{s.val}</Text>
            <Text style={[styles.statLbl, { color: s.color }]}>{s.label}</Text>
          </View>
        ))}
      </View>

      {/* Table Header */}
      <View style={styles.tableHeader}>
        <Text style={[styles.colLabel, { width: 40 }]}>Date</Text>
        <Text style={[styles.colLabel, styles.dayTimeCol]}>In</Text>
        <Text style={[styles.colLabel, styles.dayTimeCol]}>Out</Text>
        <Text style={[styles.colLabel, { width: 44 }]}>Mins</Text>
        <Text style={[styles.colLabel, { flex: 1 }]}>Status</Text>
      </View>

      {loading && (
        <ActivityIndicator style={{ marginTop: 20 }} color="#4f46e5" size="large" />
      )}
    </>
  );

  const ListFooter = () => (
    <>
      {/* Backdate Requests Section */}
      <View style={styles.sectionHeader}>
        <Ionicons name="time-outline" size={16} color="#4f46e5" />
        <Text style={styles.sectionTitle}>Backdate Requests</Text>
      </View>

      {requestData.length === 0 ? (
        <View style={styles.emptyRequests}>
          <Text style={styles.emptyText}>No backdate requests yet.</Text>
        </View>
      ) : (
        requestData.map((req, idx) => (
          <View key={idx} style={styles.requestCard}>
            <View style={styles.reqLeft}>
              <Text style={styles.reqDate}>{req.request_date}</Text>
              <Text style={styles.reqReason} numberOfLines={2}>{req.abr_reason}</Text>
            </View>
            <View style={styles.reqRight}>
              <View style={[styles.reqStatus, {
                backgroundColor:
                  req.abr_status === 'approved' ? '#ecfdf5' :
                  req.abr_status === 'rejected' ? '#fef2f2' : '#fffbeb',
              }]}>
                <Text style={[styles.reqStatusText, {
                  color:
                    req.abr_status === 'approved' ? '#059669' :
                    req.abr_status === 'rejected' ? '#dc2626' : '#d97706',
                }]}>
                  {(req.abr_status || 'pending').toUpperCase()}
                </Text>
              </View>
              {req.abr_status !== 'approved' && (
                <TouchableOpacity onPress={() => deleteRequest(req.request_id || req.id)} style={styles.delBtn}>
                  <Ionicons name="trash-outline" size={16} color="#ef4444" />
                </TouchableOpacity>
              )}
            </View>
          </View>
        ))
      )}
      <View style={{ height: 40 }} />
    </>
  );

  return (
    <View style={styles.container}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View style={styles.topBarLeft}>
          <Ionicons name="calendar-outline" size={20} color="#4f46e5" />
          <Text style={styles.topBarTitle}>My Attendance</Text>
        </View>
        <TouchableOpacity style={styles.bdBtn} onPress={() => setBdModal(true)}>
          <Ionicons name="add-circle-outline" size={16} color="#fff" />
          <Text style={styles.bdBtnText}>Backdate</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={calendarData}
        keyExtractor={(item) => item.dateStr}
        renderItem={renderDay}
        ListHeaderComponent={<ListHeader />}
        ListFooterComponent={<ListFooter />}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4f46e5" />
        }
        contentContainerStyle={styles.listContent}
      />

      {/* Backdate Request Modal */}
      <Modal visible={bdModal} transparent animationType="slide" onRequestClose={() => setBdModal(false)}>
        <View style={styles.overlay}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>📝 Backdate Request</Text>
              <TouchableOpacity onPress={() => setBdModal(false)}>
                <Ionicons name="close" size={22} color="#64748b" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.sheetBody} keyboardShouldPersistTaps="handled">
              <Text style={styles.inputLabel}>Request Date (YYYY-MM-DD)</Text>
              <TextInput
                style={styles.input}
                value={bdDate}
                onChangeText={setBdDate}
                placeholder="2025-01-15"
                placeholderTextColor="#94a3b8"
              />

              <Text style={styles.inputLabel}>Reason *</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={bdReason}
                onChangeText={setBdReason}
                placeholder="Explain why you missed marking attendance..."
                placeholderTextColor="#94a3b8"
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
              <View style={{ height: 16 }} />
            </ScrollView>

            <View style={styles.sheetFooter}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setBdModal(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.submitBtn} onPress={submitBackdateRequest} disabled={bdLoading}>
                {bdLoading
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={styles.submitText}>Submit Request</Text>
                }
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
  topBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 14,
    backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#f1f5f9',
  },
  topBarLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  topBarTitle: { fontSize: 17, fontWeight: '800', color: '#1e293b' },
  bdBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#4f46e5', paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 10,
  },
  bdBtnText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  listContent: { paddingBottom: 20 },
  monthNav: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 14, backgroundColor: '#fff',
    borderBottomWidth: 1, borderColor: '#f1f5f9',
  },
  navBtn: {
    width: 36, height: 36, borderRadius: 10, backgroundColor: '#eef2ff',
    justifyContent: 'center', alignItems: 'center',
  },
  monthLabel: { fontSize: 15, fontWeight: '800', color: '#1e293b' },
  statsRow: {
    flexDirection: 'row', padding: 12, gap: 8, backgroundColor: '#f8fafc',
  },
  statCard: {
    flex: 1, borderRadius: 12, paddingVertical: 10, alignItems: 'center',
  },
  statVal: { fontSize: 18, fontWeight: '900' },
  statLbl: { fontSize: 9, fontWeight: '700', textTransform: 'uppercase', marginTop: 2 },
  tableHeader: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 12, paddingVertical: 8,
    backgroundColor: '#f1f5f9', borderBottomWidth: 1, borderColor: '#e2e8f0',
  },
  colLabel: { fontSize: 9, fontWeight: '800', color: '#94a3b8', textTransform: 'uppercase' },
  dayRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 12, paddingVertical: 10,
    backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#f8fafc',
  },
  dayDateCol: { width: 40, alignItems: 'center' },
  dayNum: { fontSize: 14, fontWeight: '800', color: '#1e293b' },
  dayName: { fontSize: 9, fontWeight: '600', color: '#94a3b8', textTransform: 'uppercase' },
  dayTimeCol: { flex: 1, alignItems: 'center' },
  selfie: {
    width: 32, height: 32, borderRadius: 6,
    marginBottom: 3, borderWidth: 1, borderColor: '#e2e8f0',
  },
  timeText: { fontSize: 11, fontWeight: '700', color: '#1e293b' },
  noData: { fontSize: 14, color: '#cbd5e1' },
  dayMinsCol: { width: 44, alignItems: 'center' },
  minsText: { fontSize: 11, fontWeight: '600', color: '#64748b' },
  statusBadge: {
    flex: 1, paddingHorizontal: 8, paddingVertical: 5,
    borderRadius: 8, alignItems: 'center',
  },
  statusText: { fontSize: 10, fontWeight: '800', textTransform: 'uppercase' },
  sectionHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 16, paddingTop: 20, paddingBottom: 10,
  },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: '#1e293b' },
  emptyRequests: {
    marginHorizontal: 16, padding: 20, backgroundColor: '#fff',
    borderRadius: 14, alignItems: 'center', borderWidth: 1, borderColor: '#e2e8f0',
  },
  emptyText: { color: '#cbd5e1', fontStyle: 'italic' },
  requestCard: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginHorizontal: 16, marginBottom: 10, padding: 14,
    backgroundColor: '#fff', borderRadius: 14,
    borderWidth: 1, borderColor: '#e2e8f0',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04, shadowRadius: 4, elevation: 1,
  },
  reqLeft: { flex: 1 },
  reqDate: { fontSize: 13, fontWeight: '800', color: '#1e293b', marginBottom: 4 },
  reqReason: { fontSize: 12, color: '#64748b' },
  reqRight: { flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: 12 },
  reqStatus: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  reqStatusText: { fontSize: 9, fontWeight: '800', textTransform: 'uppercase' },
  delBtn: { padding: 6 },
  // Bottom Sheet
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: '80%' },
  sheetHandle: {
    width: 40, height: 4, backgroundColor: '#e2e8f0',
    borderRadius: 2, alignSelf: 'center', marginTop: 12,
  },
  sheetHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 24, paddingVertical: 16, borderBottomWidth: 1, borderColor: '#f1f5f9',
  },
  sheetTitle: { fontSize: 17, fontWeight: '800', color: '#1e293b' },
  sheetBody: { paddingHorizontal: 24, paddingTop: 20 },
  inputLabel: {
    fontSize: 11, fontWeight: '700', color: '#64748b',
    textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8,
  },
  input: {
    backgroundColor: '#f8fafc', borderWidth: 1.5, borderColor: '#e2e8f0',
    borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 14, color: '#1e293b', marginBottom: 18,
  },
  textArea: { height: 100, textAlignVertical: 'top' },
  sheetFooter: {
    flexDirection: 'row', paddingHorizontal: 24, paddingVertical: 20,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20, gap: 12,
    borderTopWidth: 1, borderColor: '#f1f5f9',
  },
  cancelBtn: {
    flex: 1, height: 50, justifyContent: 'center', alignItems: 'center',
    borderRadius: 12, backgroundColor: '#f1f5f9',
  },
  cancelText: { color: '#64748b', fontWeight: '700', fontSize: 14 },
  submitBtn: {
    flex: 2, height: 50, justifyContent: 'center', alignItems: 'center',
    borderRadius: 12, backgroundColor: '#4f46e5',
  },
  submitText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});

export default AttendanceReportScreen;
