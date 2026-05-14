import React, { useState, useEffect } from 'react';
import { 
  View, Text, StyleSheet, FlatList, TouchableOpacity, 
  ActivityIndicator, RefreshControl, Alert
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { taskService } from '../../services/api';
import moment from 'moment';
import { Ionicons } from '@expo/vector-icons';
import AddTaskModal from './AddTaskModal';
import Toast from 'react-native-toast-message';

const TaskListScreen = () => {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  const fetchTasks = async (date) => {
    setLoading(true);
    try {
      const formattedDate = moment(date).format('YYYY-MM-DD');
      const response = await taskService.fetchTasks(formattedDate);
      // Use loose equality (==) to handle potential number/string type mismatch
      const currentUserTasks = (response.data || []).filter(
        item => String(item.user_id) === String(user.id)
      );
      setTasks(currentUserTasks);
    } catch (error) {
      console.error('Error fetching tasks:', error);
      Toast.show({ type: 'error', text1: 'Fetch Failed', text2: 'Could not load your tasks.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTasks(selectedDate); }, [selectedDate]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchTasks(selectedDate);
    setRefreshing(false);
  };

  const handleDeleteTask = (id) => {
    Alert.alert('Remove Task', 'Are you sure you want to delete this task?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          try {
            await taskService.deleteTask(id);
            Toast.show({ type: 'success', text1: 'Task Removed' });
            fetchTasks(selectedDate);
          } catch {
            Toast.show({ type: 'error', text1: 'Error', text2: 'Failed to delete task' });
          }
        }
      }
    ]);
  };

  const totalEffort = tasks.reduce((sum, t) => sum + (parseInt(t.ConsumingTimeInMin) || 0), 0);
  const effortGoal = 480;
  const effortPercent = Math.min(Math.round((totalEffort / effortGoal) * 100), 100);

  const renderTaskItem = ({ item }) => (
    <View style={styles.taskCard}>
      <View style={styles.taskTop}>
        <View style={styles.projectBadge}>
          <Ionicons name="briefcase-outline" size={12} color="#4f46e5" />
          <Text style={styles.projectBadgeText}>{item.ProjectOrClientName}</Text>
        </View>
        <View style={styles.timeTag}>
          <Ionicons name="time-outline" size={12} color="#f59e0b" />
          <Text style={styles.timeTagText}>{item.ConsumingTimeInMin} min</Text>
        </View>
      </View>

      <Text style={styles.categoryText}>{item.Category} · {item.SubCategory}</Text>
      <Text style={styles.taskDesc} numberOfLines={2}>{item.TaskDescription}</Text>

      <View style={styles.taskFooter}>
        <View style={[
          styles.statusChip,
          item.PostCreativeStatus === 'Complete' ? styles.chipGreen : styles.chipAmber
        ]}>
          <Ionicons
            name={item.PostCreativeStatus === 'Complete' ? 'checkmark-circle-outline' : 'ellipse-outline'}
            size={12}
            color={item.PostCreativeStatus === 'Complete' ? '#059669' : '#d97706'}
          />
          <Text style={[
            styles.statusChipText,
            item.PostCreativeStatus === 'Complete' ? styles.chipGreenText : styles.chipAmberText
          ]}>
            {item.PostCreativeStatus || 'In Progress'}
          </Text>
        </View>

        <View style={styles.actionsRow}>
          <TouchableOpacity
            onPress={() => { setEditingTask(item); setIsModalVisible(true); }}
            style={styles.actionBtn}
          >
            <Ionicons name="create-outline" size={18} color="#4f46e5" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => handleDeleteTask(item.id)} style={styles.actionBtn}>
            <Ionicons name="trash-outline" size={18} color="#ef4444" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  const changeDate = (days) => {
    const newDate = moment(selectedDate).add(days, 'days').toDate();
    if (moment(newDate).isAfter(moment(), 'day')) return; // can't navigate to future
    setSelectedDate(newDate);
  };

  return (
    <View style={styles.container}>
      {/* Header bar */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => changeDate(-1)} style={styles.navBtn}>
          <Ionicons name="chevron-back-outline" size={20} color="#4f46e5" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerDate}>{moment(selectedDate).format('ddd, MMMM Do')}</Text>
          <Text style={styles.headerSub}>{tasks.length} task{tasks.length !== 1 ? 's' : ''} logged</Text>
        </View>
        <View style={styles.headerRight}>
          {!moment(selectedDate).isSame(moment(), 'day') ? (
            <TouchableOpacity onPress={() => changeDate(1)} style={styles.navBtn}>
              <Ionicons name="chevron-forward-outline" size={20} color="#4f46e5" />
            </TouchableOpacity>
          ) : (
            <View style={styles.effortBox}>
              <Text style={styles.effortPct}>{effortPercent}%</Text>
              <Text style={styles.effortLabel}>of 8h goal</Text>
            </View>
          )}
        </View>
      </View>

      {/* Effort bar */}
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${effortPercent}%` }]} />
      </View>

      <FlatList
        data={tasks}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderTaskItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4f46e5" />}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator style={{ marginTop: 60 }} color="#4f46e5" size="large" />
          ) : (
            <View style={styles.empty}>
              <Ionicons name="document-outline" size={56} color="#cbd5e1" />
              <Text style={styles.emptyTitle}>No tasks yet</Text>
              <Text style={styles.emptySub}>Tap + to log today's work activity.</Text>
            </View>
          )
        }
      />

      {/* Total bar */}
      {tasks.length > 0 && (
        <View style={styles.totalBar}>
          <Ionicons name="analytics-outline" size={16} color="#4f46e5" />
          <Text style={styles.totalText}>
            Total: <Text style={styles.totalValue}>{totalEffort} min</Text>
            {totalEffort >= effortGoal ? '  ✅ Goal Hit!' : `  · ${effortGoal - totalEffort} min remaining`}
          </Text>
        </View>
      )}

      {/* FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => { setEditingTask(null); setIsModalVisible(true); }}
      >
        <Ionicons name="add" color="#fff" size={28} />
      </TouchableOpacity>

      <AddTaskModal
        visible={isModalVisible}
        onClose={() => setIsModalVisible(false)}
        onSuccess={() => fetchTasks(selectedDate)}
        task={editingTask}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#f1f5f9',
  },
  navBtn: {
    width: 36, height: 36, borderRadius: 10, backgroundColor: '#eef2ff',
    justifyContent: 'center', alignItems: 'center',
  },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerRight: { width: 64, alignItems: 'flex-end' },
  headerDate: { fontSize: 15, fontWeight: '700', color: '#1e293b' },
  headerSub: { fontSize: 11, color: '#94a3b8', fontWeight: '500', marginTop: 2 },
  effortBox: { alignItems: 'flex-end' },
  effortPct: { fontSize: 18, fontWeight: '800', color: '#4f46e5' },
  effortLabel: { fontSize: 10, color: '#94a3b8', fontWeight: '600' },
  progressTrack: { height: 3, backgroundColor: '#e0e7ff' },
  progressFill: { height: 3, backgroundColor: '#4f46e5', borderRadius: 2 },
  listContent: { padding: 16, paddingBottom: 120 },
  taskCard: {
    backgroundColor: '#fff', borderRadius: 18, padding: 16,
    marginBottom: 14, borderWidth: 1, borderColor: '#e2e8f0',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04, shadowRadius: 4, elevation: 1,
  },
  taskTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  projectBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: '#eef2ff', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20,
  },
  projectBadgeText: { fontSize: 11, fontWeight: '700', color: '#4f46e5' },
  timeTag: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: '#fffbeb', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20,
  },
  timeTagText: { fontSize: 11, fontWeight: '700', color: '#d97706' },
  categoryText: { fontSize: 12, color: '#94a3b8', fontWeight: '500', marginBottom: 8 },
  taskDesc: { fontSize: 14, color: '#475569', lineHeight: 20, marginBottom: 14 },
  taskFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statusChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20 },
  chipGreen: { backgroundColor: '#ecfdf5' },
  chipAmber: { backgroundColor: '#fffbeb' },
  statusChipText: { fontSize: 11, fontWeight: '700' },
  chipGreenText: { color: '#059669' },
  chipAmberText: { color: '#d97706' },
  actionsRow: { flexDirection: 'row', gap: 8 },
  actionBtn: { padding: 6, borderRadius: 8, backgroundColor: '#f8fafc' },
  empty: { alignItems: 'center', justifyContent: 'center', marginTop: 60 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#94a3b8', marginTop: 16 },
  emptySub: { fontSize: 13, color: '#cbd5e1', textAlign: 'center', marginTop: 6, paddingHorizontal: 40 },
  totalBar: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#fff', paddingVertical: 12, paddingHorizontal: 20,
    borderTopWidth: 1, borderColor: '#e2e8f0', position: 'absolute', bottom: 80, left: 0, right: 0,
  },
  totalText: { fontSize: 13, color: '#475569', fontWeight: '500' },
  totalValue: { fontWeight: '800', color: '#4f46e5' },
  fab: {
    position: 'absolute', bottom: 24, right: 24, width: 58, height: 58,
    borderRadius: 29, backgroundColor: '#4f46e5', justifyContent: 'center', alignItems: 'center',
    shadowColor: '#4f46e5', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4,
    shadowRadius: 12, elevation: 8,
  },
});

export default TaskListScreen;
