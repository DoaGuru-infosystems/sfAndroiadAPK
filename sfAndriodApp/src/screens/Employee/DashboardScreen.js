import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, RefreshControl, Alert, Image, Platform
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { attendanceService, employeeService, appService, notificationService } from '../../services/api';
import moment from 'moment';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import Toast from 'react-native-toast-message';
import UpdateModal from '../../components/UpdateModal';
import AutoCamera from '../../components/AutoCamera';
import { getProfileImageUrl } from '../../utils/imageHelper';

import appJson from '../../../app.json';

const APP_VERSION = appJson.expo.version; // Reads from app.json automatically

// ─ Sub-component for Clock to prevent Dashboard re-renders ─
const LiveClock = React.memo(() => {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <View style={styles.clockCard}>
      <Ionicons name="time-outline" size={18} color="#4f46e5" />
      <Text style={styles.clockText}>{moment(time).format('hh:mm:ss A')}</Text>
      <Text style={styles.clockDate}>{moment().format('ddd, MMM Do')}</Text>
    </View>
  );
});

const DashboardScreen = ({ navigation }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [attendanceData, setAttendanceData] = useState([]);
  const [leaveStatus, setLeaveStatus] = useState([]);
  const [profile, setProfile] = useState(null);

  // Update & Notif State
  const [updateInfo, setUpdateInfo] = useState({ visible: false, version: '', url: '', notes: '' });
  const [unreadCount, setUnreadCount] = useState(0);

  // AutoCamera State
  const [cameraVisible, setCameraVisible] = useState(false);
  const [attType, setAttType] = useState(null);

  const fetchDashboardData = async () => {
    try {
      const [attRes, leaveRes, profRes, verRes, notifRes] = await Promise.all([
        attendanceService.getCheckInStatus(user.id),
        employeeService.getLeaveStatus(user.id),
        employeeService.getEmployeeProfile(user.id),
        appService.getLatestVersion().catch(() => null), // Silently handle if JSON not found yet
        notificationService.getNotifications(user.id).catch(() => null),
      ]);
      
      setAttendanceData(attRes.data);
      setLeaveStatus(leaveRes.data);
      setProfile(Array.isArray(profRes.data) ? profRes.data[0] : profRes.data);

      // Handle Notifications
      if (notifRes && notifRes.data && notifRes.data.success) {
        setUnreadCount(notifRes.data.data.filter(n => !n.is_read).length);
      }

      // Check for Update
      if (verRes && verRes.data) {
        const { version, downloadUrl, releaseNotes } = verRes.data;
        if (version && version !== APP_VERSION) {
          setUpdateInfo({ visible: true, version, url: downloadUrl, notes: releaseNotes });
        }
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchDashboardData();
    setRefreshing(false);
  };

  const handleAttendanceClick = async (type) => {
    setLoading(true);
    try {
      const { status: locationStatus } = await Location.requestForegroundPermissionsAsync();

      if (locationStatus !== 'granted') {
        Alert.alert('Permission Denied', 'Location access is required for attendance.');
        setLoading(false);
        return;
      }

      setAttType(type);
      setCameraVisible(true);
    } catch (error) {
      console.error("Permission error:", error);
    } finally {
      setLoading(false);
    }
  };

  const processAttendance = async (photo) => {
    setCameraVisible(false);
    setLoading(true);
    try {
      const location = await Location.getCurrentPositionAsync({});
      const formData = new FormData();
      formData.append('user_id', user.id);
      formData.append('latitude', location.coords.latitude);
      formData.append('longitude', location.coords.longitude);

      const uri = photo.uri;
      const filename = uri.split('/').pop() || 'selfie.jpg';
      const match = /\.(\w+)$/.exec(filename);
      const fileType = match ? `image/${match[1]}` : 'image/jpeg';
      formData.append('selfie', { uri, name: filename, type: fileType });

      const response = attType === 'IN'
        ? await attendanceService.checkIn(formData)
        : await attendanceService.checkOut(formData);

      if (response.data.success) {
        Toast.show({
          type: 'success',
          text1: attType === 'IN' ? 'Checked In!' : 'Checked Out!',
          text2: attType === 'OUT' ? `Work: ${response.data.work_minutes} min` : 'Have a great day!',
        });
        await fetchDashboardData();
      } else {
        Alert.alert('Attendance Error', response.data.message || 'Please try again.');
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Attendance Error', 'Failed to process attendance. Please try again.');
    } finally {
      setLoading(false);
      setAttType(null);
    }
  };

  const status = useMemo(() => {
    if (leaveStatus.length > 0) return 'ON_LEAVE';
    if (!attendanceData[0]?.login_time) return 'NOT_LOGGED_IN';
    if (!attendanceData[0]?.logout_time) return 'LOGGED_IN';
    return 'COMPLETED';
  }, [attendanceData, leaveStatus]);

  const shiftDuration = useMemo(() => {
    if (!attendanceData[0]?.login_time) return '0:00';
    const login = moment(attendanceData[0].login_time, 'HH:mm:ss');
    const end = attendanceData[0].logout_time
      ? moment(attendanceData[0].logout_time, 'HH:mm:ss')
      : moment(); // Use moment() directly instead of currentTime state
    const diff = moment.duration(end.diff(login));
    return `${Math.floor(diff.asHours())}h ${String(diff.minutes()).padStart(2, '0')}m`;
  }, [attendanceData]);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4f46e5" />}
      >
        {/* ═══ Branded Top Header ═══ */}
        <View style={styles.brandHeader}>
          <View style={styles.brandLeft}>
            <View style={styles.logoBox}>
              <Image
                source={require('../../../assets/logo.png')}
                style={styles.logoImage}
                resizeMode="contain"
              />
            </View>
            <View>
              <Text style={styles.brandName}>DOAGURU INFOSYSTEMS</Text>
              <Text style={styles.brandSub}>WORKSPACE</Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity 
              style={styles.notifBtn} 
              onPress={() => navigation.navigate('Notifications')}
            >
              <Ionicons name="notifications-outline" size={24} color="#fff" />
              {unreadCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity style={styles.avatarContainer} onPress={() => navigation.navigate('Profile')}>
              <Image
                source={{
                  uri: getProfileImageUrl(profile?.profileIMG, user?.full_name)
                }}
                style={styles.avatar}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Greeting strip */}
        <View style={styles.greetRow}>
          <View>
            <Text style={styles.greeting}>Good {moment().hour() < 12 ? 'Morning' : moment().hour() < 17 ? 'Afternoon' : 'Evening'} 👋</Text>
            <Text style={styles.userName}>{user?.full_name}</Text>
          </View>
        </View>

      {/* Live Clock Component (Self-contained for performance) */}
      <LiveClock />

      {/* Attendance Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Daily Attendance</Text>

        <View style={styles.timeRow}>
          <View style={styles.timeBox}>
            <Ionicons name="log-in-outline" size={20} color="#10b981" />
            <Text style={styles.timeLabel}>Check In</Text>
            <Text style={styles.timeValue}>
              {attendanceData[0]?.login_time
                ? moment(attendanceData[0].login_time, 'HH:mm:ss').format('hh:mm A')
                : '--:--'}
            </Text>
          </View>
          <View style={styles.timeSep} />
          <View style={styles.timeBox}>
            <Ionicons name="log-out-outline" size={20} color="#ef4444" />
            <Text style={styles.timeLabel}>Check Out</Text>
            <Text style={styles.timeValue}>
              {attendanceData[0]?.logout_time
                ? moment(attendanceData[0].logout_time, 'HH:mm:ss').format('hh:mm A')
                : '--:--'}
            </Text>
          </View>
        </View>

        {status === 'ON_LEAVE' && (
          <View style={[styles.actionBtn, { backgroundColor: '#fef2f2', borderColor: '#fca5a5' }]}>
            <Ionicons name="alert-circle-outline" size={20} color="#ef4444" />
            <Text style={[styles.actionBtnText, { color: '#ef4444' }]}>You are ON LEAVE today</Text>
          </View>
        )}

        {status === 'NOT_LOGGED_IN' && (
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: '#10b981' }]}
            onPress={() => handleAttendanceClick('IN')}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="#fff" /> : (
              <>
                <Ionicons name="camera-outline" size={20} color="#fff" />
                <Text style={[styles.actionBtnText, { color: '#fff' }]}>
                  {loading ? 'Processing...' : 'Check In Now'}
                </Text>
              </>
            )}
          </TouchableOpacity>
        )}

        {status === 'LOGGED_IN' && (
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: '#ef4444' }]}
            onPress={() => handleAttendanceClick('OUT')}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="#fff" /> : (
              <>
                <Ionicons name="camera-outline" size={20} color="#fff" />
                <Text style={[styles.actionBtnText, { color: '#fff' }]}>
                  {loading ? 'Processing...' : 'Check Out Now'}
                </Text>
              </>
            )}
          </TouchableOpacity>
        )}

        {status === 'COMPLETED' && (
          <View style={[styles.actionBtn, { backgroundColor: '#ecfdf5', borderColor: '#6ee7b7' }]}>
            <Ionicons name="checkmark-circle-outline" size={20} color="#10b981" />
            <Text style={[styles.actionBtnText, { color: '#059669' }]}>Shift Completed Successfully</Text>
          </View>
        )}
      </View>

      {/* Stats */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Ionicons name="trending-up-outline" size={28} color="#4f46e5" />
          <Text style={styles.statValue}>{shiftDuration}</Text>
          <Text style={styles.statLabel}>Work Duration</Text>
        </View>
        <TouchableOpacity style={styles.statCard} onPress={() => navigation.navigate('Tasks')}>
          <Ionicons name="clipboard-outline" size={28} color="#f59e0b" />
          <Text style={styles.statValue}>Tasks</Text>
          <Text style={styles.statLabel}>View Today's Log</Text>
          <Ionicons name="chevron-forward-outline" size={14} color="#cbd5e1" style={styles.statArrow} />
        </TouchableOpacity>
      </View>

      {/* Notice */}
      <View style={styles.notice}>
        <Ionicons name="location-outline" size={16} color="#4f46e5" />
        <Text style={styles.noticeText}>
          Attendance is verified using your live location and a selfie capture.
        </Text>
      </View>

      <View style={{ height: 32 }} />
      </ScrollView>

      {/* ── Update Modal ── */}
      <UpdateModal 
        visible={updateInfo.visible}
        latestVersion={updateInfo.version}
        downloadUrl={updateInfo.url}
        releaseNotes={updateInfo.notes}
      />

      {/* ── In-App Auto Camera ── */}
      <AutoCamera 
        visible={cameraVisible}
        onClose={() => setCameraVisible(false)}
        onCapture={processAttendance}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },

  // ─── Branded Header ───────────────────────────────────
  brandHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: '#00173dff', paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 50 : 40, paddingBottom: 14,
  },
  brandLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logoBox: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 6,
    overflow: 'hidden', padding: 4
  },
  logoImage: { width: '120%', height: '120%' },
  brandName: { fontSize: 13, fontWeight: '900', color: '#fff', letterSpacing: 0.5 },
  brandSub: { fontSize: 9, fontWeight: '800', color: '#6366f1', letterSpacing: 3, textTransform: 'uppercase', marginTop: 1 },
  avatarContainer: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: '#4f46e5', overflow: 'hidden' },
  avatar: { width: '100%', height: '100%' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  notifBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center', position: 'relative' },
  badge: {
    position: 'absolute', top: 4, right: 4,
    backgroundColor: '#ef4444', minWidth: 16, height: 16,
    borderRadius: 8, justifyContent: 'center', alignItems: 'center',
    paddingHorizontal: 4, borderWidth: 1.5, borderColor: '#00173dff',
  },
  badgeText: { color: '#fff', fontSize: 8, fontWeight: '900' },

  // ─── Greeting Strip ───────────────────────────────────
  greetRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 14,
    borderBottomWidth: 1, borderColor: '#f1f5f9', marginBottom: 16,
  },
  greeting: { fontSize: 12, color: '#94a3b8', fontWeight: '600' },
  userName: { fontSize: 20, fontWeight: '800', color: '#1e293b', marginTop: 2 },
  shiftPill: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: '#eef2ff', paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: 20, borderWidth: 1, borderColor: '#e0e7ff',
  },
  shiftText: { fontSize: 14, fontWeight: '800', color: '#4f46e5' },
  shiftLabel: { fontSize: 10, color: '#6366f1', fontWeight: '600' },

  // ─── Content Padding ──────────────────────────────────
  clockCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#eef2ff',
    borderRadius: 14, padding: 14, marginBottom: 20, gap: 10,
    borderWidth: 1, borderColor: '#e0e7ff', marginHorizontal: 16,
  },
  clockText: { fontSize: 18, fontWeight: '800', color: '#4f46e5', flex: 1 },
  clockDate: { fontSize: 12, color: '#6366f1', fontWeight: '600' },
  card: {
    backgroundColor: '#fff', borderRadius: 24, padding: 22,
    marginBottom: 20, marginHorizontal: 16, borderWidth: 1, borderColor: '#e2e8f0',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 20 },
  timeRow: { flexDirection: 'row', marginBottom: 24 },
  timeBox: { flex: 1, alignItems: 'center', gap: 4 },
  timeSep: { width: 1, backgroundColor: '#f1f5f9', marginHorizontal: 12 },
  timeLabel: { fontSize: 11, color: '#94a3b8', fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  timeValue: { fontSize: 20, fontWeight: '800', color: '#1e293b' },
  actionBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    paddingVertical: 16, borderRadius: 16, borderWidth: 1, borderColor: 'transparent',
  },
  actionBtnText: { fontSize: 16, fontWeight: '700' },
  statsRow: { flexDirection: 'row', gap: 16, marginBottom: 20, paddingHorizontal: 16 },
  statCard: {
    flex: 1, backgroundColor: '#fff', borderRadius: 20, padding: 18,
    borderWidth: 1, borderColor: '#e2e8f0', position: 'relative',
  },
  statValue: { fontSize: 18, fontWeight: '800', color: '#1e293b', marginTop: 10 },
  statLabel: { fontSize: 12, color: '#64748b', fontWeight: '500', marginTop: 2 },
  statArrow: { position: 'absolute', top: 16, right: 16 },
  notice: {
    flexDirection: 'row', backgroundColor: '#f1f5f9', marginHorizontal: 16,
    padding: 14, borderRadius: 12, gap: 10, alignItems: 'center',
  },
  noticeText: { flex: 1, fontSize: 12, color: '#64748b', lineHeight: 18 },
});

export default DashboardScreen;
