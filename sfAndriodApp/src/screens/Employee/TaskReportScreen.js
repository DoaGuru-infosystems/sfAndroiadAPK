import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, RefreshControl
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { taskService } from '../../services/api';
import moment from 'moment';
import { Ionicons } from '@expo/vector-icons';

const PAGE_SIZE = 10;

const TaskReportScreen = () => {
  const { user } = useAuth();
  const [allTasks, setAllTasks]     = useState([]);
  const [loading, setLoading]       = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage]             = useState(1);

  const fetchAllTasks = async () => {
    setLoading(true);
    try {
      const res = await taskService.getUserAllTasks(user.id);
      const sorted = (Array.isArray(res.data) ? res.data : [])
        .sort((a, b) => new Date(b.task_date) - new Date(a.task_date));
      setAllTasks(sorted);
      setPage(1);
    } catch (e) {
      console.error('Task report fetch:', e?.response?.data || e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAllTasks(); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchAllTasks();
    setRefreshing(false);
  };

  const totalPages = Math.max(1, Math.ceil(allTasks.length / PAGE_SIZE));
  const pagedTasks = allTasks.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const totalMinutes = allTasks.reduce((s, t) => s + (parseInt(t.ConsumingTimeInMin) || 0), 0);
  const totalHours = (totalMinutes / 60).toFixed(1);

  const renderTask = ({ item, index }) => {
    const globalIndex = (page - 1) * PAGE_SIZE + index + 1;
    return (
      <View style={styles.taskCard}>
        <View style={styles.taskTop}>
          <View style={styles.indexBadge}>
            <Text style={styles.indexText}>#{globalIndex}</Text>
          </View>
          <View style={styles.projectBadge}>
            <Ionicons name="briefcase-outline" size={11} color="#4f46e5" />
            <Text style={styles.projectText} numberOfLines={1}>{item.ProjectOrClientName}</Text>
          </View>
          <View style={styles.timeBadge}>
            <Ionicons name="time-outline" size={11} color="#f59e0b" />
            <Text style={styles.timeText}>{item.ConsumingTimeInMin} min</Text>
          </View>
        </View>

        <View style={styles.catRow}>
          <Text style={styles.catText}>{item.Category}</Text>
          {(item.SubCategory || item.subCategory) ? (
            <>
              <Text style={styles.catDot}> · </Text>
              <Text style={styles.subCatText}>{item.SubCategory || item.subCategory}</Text>
            </>
          ) : null}
        </View>

        <Text style={styles.desc} numberOfLines={2}>{item.TaskDescription}</Text>

        <View style={styles.taskFooter}>
          <View style={styles.dateBadge}>
            <Ionicons name="calendar-outline" size={11} color="#94a3b8" />
            <Text style={styles.dateText}>{item.task_date}</Text>
          </View>
          {item.PostCreativeStatus ? (
            <View style={[
              styles.statusChip,
              item.PostCreativeStatus === 'Complete' ? styles.chipGreen : styles.chipAmber,
            ]}>
              <Text style={[
                styles.statusChipText,
                item.PostCreativeStatus === 'Complete' ? styles.chipGreenText : styles.chipAmberText,
              ]}>
                {item.PostCreativeStatus}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    );
  };

  const ListHeader = () => (
    <View style={styles.summary}>
      <View style={styles.summaryItem}>
        <Ionicons name="clipboard-outline" size={22} color="#4f46e5" />
        <Text style={styles.summaryVal}>{allTasks.length}</Text>
        <Text style={styles.summaryLbl}>Total Tasks</Text>
      </View>
      <View style={styles.summaryDiv} />
      <View style={styles.summaryItem}>
        <Ionicons name="time-outline" size={22} color="#f59e0b" />
        <Text style={styles.summaryVal}>{totalMinutes}</Text>
        <Text style={styles.summaryLbl}>Total Mins</Text>
      </View>
      <View style={styles.summaryDiv} />
      <View style={styles.summaryItem}>
        <Ionicons name="trending-up-outline" size={22} color="#10b981" />
        <Text style={styles.summaryVal}>{totalHours}h</Text>
        <Text style={styles.summaryLbl}>Total Hours</Text>
      </View>
    </View>
  );

  const ListFooter = () => {
    if (totalPages <= 1) return <View style={{ height: 30 }} />;
    return (
      <View style={styles.pagination}>
        <TouchableOpacity
          style={[styles.pageBtn, page === 1 && styles.pageBtnDisabled]}
          onPress={() => setPage(p => Math.max(1, p - 1))}
          disabled={page === 1}
        >
          <Ionicons name="chevron-back-outline" size={18} color={page === 1 ? '#cbd5e1' : '#4f46e5'} />
        </TouchableOpacity>

        <Text style={styles.pageInfo}>Page {page} of {totalPages}</Text>

        <TouchableOpacity
          style={[styles.pageBtn, page === totalPages && styles.pageBtnDisabled]}
          onPress={() => setPage(p => Math.min(totalPages, p + 1))}
          disabled={page === totalPages}
        >
          <Ionicons name="chevron-forward-outline" size={18} color={page === totalPages ? '#cbd5e1' : '#4f46e5'} />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <View style={styles.topLeft}>
          <Ionicons name="document-text-outline" size={20} color="#10b981" />
          <Text style={styles.topTitle}>Task History</Text>
        </View>
        {allTasks.length > 0 && (
          <Text style={styles.taskCount}>{allTasks.length} tasks</Text>
        )}
      </View>

      {loading && !refreshing ? (
        <ActivityIndicator style={{ marginTop: 80 }} size="large" color="#10b981" />
      ) : (
        <FlatList
          data={pagedTasks}
          keyExtractor={(item) => item.id?.toString() || Math.random().toString()}
          renderItem={renderTask}
          ListHeaderComponent={<ListHeader />}
          ListFooterComponent={<ListFooter />}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#10b981" />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="document-outline" size={56} color="#cbd5e1" />
              <Text style={styles.emptyTitle}>No Tasks Yet</Text>
              <Text style={styles.emptySub}>Your logged tasks will appear here.</Text>
            </View>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#f1f5f9' },
  topLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  topTitle: { fontSize: 17, fontWeight: '800', color: '#1e293b' },
  taskCount: { fontSize: 12, color: '#94a3b8', fontWeight: '600' },
  listContent: { paddingBottom: 20 },
  summary: { flexDirection: 'row', backgroundColor: '#fff', marginBottom: 12, borderBottomWidth: 1, borderColor: '#f1f5f9' },
  summaryItem: { flex: 1, alignItems: 'center', paddingVertical: 18, gap: 4 },
  summaryDiv: { width: 1, backgroundColor: '#f1f5f9', marginVertical: 16 },
  summaryVal: { fontSize: 20, fontWeight: '900', color: '#1e293b' },
  summaryLbl: { fontSize: 10, color: '#94a3b8', fontWeight: '700', textTransform: 'uppercase' },
  taskCard: { marginHorizontal: 16, marginBottom: 12, backgroundColor: '#fff', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#e2e8f0', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  taskTop: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  indexBadge: { backgroundColor: '#f1f5f9', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  indexText: { fontSize: 10, fontWeight: '800', color: '#94a3b8' },
  projectBadge: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#eef2ff', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20 },
  projectText: { fontSize: 11, fontWeight: '700', color: '#4f46e5', flex: 1 },
  timeBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#fffbeb', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20 },
  timeText: { fontSize: 11, fontWeight: '700', color: '#d97706' },
  catRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  catText: { fontSize: 12, color: '#94a3b8', fontWeight: '600' },
  catDot: { fontSize: 12, color: '#cbd5e1' },
  subCatText: { fontSize: 12, color: '#94a3b8', fontWeight: '600' },
  desc: { fontSize: 13, color: '#475569', lineHeight: 19, marginBottom: 10 },
  taskFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dateBadge: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dateText: { fontSize: 11, color: '#94a3b8', fontWeight: '600' },
  statusChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20 },
  chipGreen: { backgroundColor: '#ecfdf5' },
  chipAmber: { backgroundColor: '#fffbeb' },
  statusChipText: { fontSize: 10, fontWeight: '800' },
  chipGreenText: { color: '#059669' },
  chipAmberText: { color: '#d97706' },
  pagination: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 20, gap: 16 },
  pageBtn: { width: 40, height: 40, borderRadius: 10, backgroundColor: '#eef2ff', justifyContent: 'center', alignItems: 'center' },
  pageBtnDisabled: { backgroundColor: '#f8fafc' },
  pageInfo: { fontSize: 13, fontWeight: '700', color: '#475569' },
  emptyBox: { alignItems: 'center', paddingTop: 80 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: '#94a3b8', marginTop: 14 },
  emptySub: { fontSize: 13, color: '#cbd5e1', marginTop: 6, textAlign: 'center', paddingHorizontal: 40 },
});

export default TaskReportScreen;
