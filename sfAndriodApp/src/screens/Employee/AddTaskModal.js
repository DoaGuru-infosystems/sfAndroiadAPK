import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, Modal, TextInput,
  TouchableOpacity, ScrollView, ActivityIndicator,
  KeyboardAvoidingView, Platform, Alert
} from 'react-native';
import { employeeService, taskService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';

const AddTaskModal = ({ visible, onClose, onSuccess, task }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [projects, setProjects] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  // Keeps raw user-assignment records (project_id, category_id)
  const [userAssignments, setUserAssignments] = useState([]);

  const defaultForm = {
    ProjectOrClientName: '',
    Category: '',
    subCategory: '',
    TaskDescription: '',
    ConsumingTimeInMin: '',
    PostCreativeStatus: 'In Progress',
    task_date: new Date().toISOString().split('T')[0],
  };

  const [formData, setFormData] = useState(defaultForm);

  useEffect(() => {
    if (visible) {
      fetchProjects();
      if (task) {
        setFormData({
          ...defaultForm,
          ...task,
          subCategory: task.subCategory || task.SubCategory || '',
          task_date: task.task_date || new Date().toISOString().split('T')[0],
        });
        if (task.ProjectOrClientName) handleProjectSelect(task.ProjectOrClientName, true);
      } else {
        setFormData(defaultForm);
        setCategories([]);
        setSubCategories([]);
      }
    }
  }, [visible, task]);

  // ─── FIX: cross-reference user assignments with all projects to get names ───
  const fetchProjects = async () => {
    try {
      const [allProjectsRes, userProjectRes] = await Promise.all([
        employeeService.getProjects(),           // GET /projects → [{id, name}, ...]
        employeeService.getProjectById(user.id), // GET /getProject/:id → [{project_id, category_id}, ...]
      ]);

      const allProjects    = Array.isArray(allProjectsRes.data) ? allProjectsRes.data : [];
      const userAssigns    = Array.isArray(userProjectRes.data)  ? userProjectRes.data  : [];
      setUserAssignments(userAssigns);

      const assignedIds    = userAssigns.map(a => Number(a.project_id));
      const matchedProjects = allProjects.filter(p => assignedIds.includes(Number(p.id)));

      // Fallback: if no match found, show all projects so employee isn't stuck
      setProjects(matchedProjects.length > 0 ? matchedProjects : allProjects);
    } catch (error) {
      console.error('Error fetching projects:', error?.response?.data || error.message);
      Toast.show({ type: 'error', text1: 'Could not load projects', text2: 'Check your connection.' });
    }
  };

  // ─── FIX: filter categories by user's assigned category_id ───────────────────
  const handleProjectSelect = async (projectName, isInitialLoad = false, assigns = userAssignments) => {
    if (!isInitialLoad) {
      setFormData(prev => ({ ...prev, ProjectOrClientName: projectName, Category: '', subCategory: '' }));
      setCategories([]);
      setSubCategories([]);
    }
    try {
      const res = await employeeService.getCategoryList(encodeURIComponent(projectName));
      const allCats  = Array.isArray(res.data) ? res.data : [];
      const catIds   = assigns.map(a => Number(a.category_id));
      const matched  = allCats.filter(c => catIds.includes(Number(c.id)));
      const finalCats = matched.length > 0 ? matched : allCats;

      setCategories(finalCats);
      if (isInitialLoad && task?.Category) handleCategorySelect(task.Category, true, finalCats);
    } catch (error) {
      console.error('Error fetching categories:', error?.response?.data || error.message);
    }
  };

  const handleCategorySelect = async (categoryName, isInitialLoad = false, catList = categories) => {
    if (!isInitialLoad) {
      setFormData(prev => ({ ...prev, Category: categoryName, subCategory: '' }));
      setSubCategories([]);
    }
    try {
      const selectedCategory = catList.find(c => c.name === categoryName);
      if (selectedCategory) {
        const res = await employeeService.getSubCategoryList(selectedCategory.id);
        setSubCategories(Array.isArray(res.data) ? res.data : []);
      }
    } catch (error) {
      console.error('Error fetching subcategories:', error?.response?.data || error.message);
    }
  };

  const handleSubmit = async () => {
    const { ProjectOrClientName, Category, subCategory, TaskDescription, ConsumingTimeInMin } = formData;
    if (!ProjectOrClientName || !Category || !subCategory || !TaskDescription || !ConsumingTimeInMin) {
      Alert.alert('Missing Fields', 'Please fill in all required fields before saving.');
      return;
    }
    setLoading(true);
    try {
      const payload = {
        ...formData,
        SubCategory: formData.subCategory, // send both for API compatibility
        user_id: user.id,
        user_full_name: user.full_name,
        PostCreativeStatus: formData.PostCreativeStatus || 'In Progress',
      };
      if (task) {
        await taskService.updateTask(payload);
        Toast.show({ type: 'success', text1: 'Task Updated ✅' });
      } else {
        await taskService.addTask(payload);
        Toast.show({ type: 'success', text1: 'Task Added ✅' });
      }
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error saving task:', error?.response?.data || error.message);
      Alert.alert('Save Failed', error?.response?.data?.message || 'Failed to save task. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const ChipGroup = ({ label, items, selected, onSelect, emptyMsg }) => (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{label}</Text>
      {items.length === 0 ? (
        <Text style={styles.emptyChipMsg}>{emptyMsg || 'No options available'}</Text>
      ) : (
        <View style={styles.chips}>
          {items.map((item, i) => (
            <TouchableOpacity
              key={i}
              style={[styles.chip, selected === item.name && styles.chipActive]}
              onPress={() => onSelect(item.name)}
            >
              <Text style={[styles.chipText, selected === item.name && styles.chipTextActive]}>
                {item.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.sheet}
        >
          <View style={styles.handleBar} />

          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>{task ? '✏️ Edit Task' : '➕ New Task'}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color="#64748b" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>

            {/* Project */}
            <ChipGroup
              label="Project / Client *"
              items={projects}
              selected={formData.ProjectOrClientName}
              onSelect={(name) => handleProjectSelect(name, false, userAssignments)}
              emptyMsg="Loading projects..."
            />

            {/* Category — only shown after project picked */}
            {formData.ProjectOrClientName !== '' && (
              <ChipGroup
                label="Category *"
                items={categories}
                selected={formData.Category}
                onSelect={(name) => handleCategorySelect(name)}
                emptyMsg="No categories found for this project."
              />
            )}

            {/* SubCategory — only shown after category picked */}
            {formData.Category !== '' && (
              <ChipGroup
                label="Process / Sub-Category *"
                items={subCategories}
                selected={formData.subCategory}
                onSelect={(name) => setFormData(p => ({ ...p, subCategory: name }))}
                emptyMsg="No sub-categories found."
              />
            )}

            {/* Description */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Task Description *</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="What did you work on? Be specific..."
                multiline
                numberOfLines={4}
                value={formData.TaskDescription}
                onChangeText={text => setFormData(p => ({ ...p, TaskDescription: text }))}
                textAlignVertical="top"
                placeholderTextColor="#94a3b8"
              />
            </View>

            {/* Time + Date */}
            <View style={styles.row}>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.label}>Time (min) *</Text>
                <View style={styles.inputWithIcon}>
                  <Ionicons name="timer-outline" size={18} color="#94a3b8" style={{ marginRight: 8 }} />
                  <TextInput
                    style={styles.rowInput}
                    placeholder="e.g. 60"
                    keyboardType="numeric"
                    value={formData.ConsumingTimeInMin.toString()}
                    onChangeText={text => setFormData(p => ({ ...p, ConsumingTimeInMin: text }))}
                    placeholderTextColor="#94a3b8"
                  />
                </View>
              </View>
              <View style={[styles.inputGroup, { flex: 1, marginLeft: 12 }]}>
                <Text style={styles.label}>Date *</Text>
                <View style={styles.inputWithIcon}>
                  <Ionicons name="calendar-outline" size={18} color="#94a3b8" style={{ marginRight: 8 }} />
                  <TextInput
                    style={styles.rowInput}
                    placeholder="YYYY-MM-DD"
                    value={formData.task_date}
                    onChangeText={text => setFormData(p => ({ ...p, task_date: text }))}
                    placeholderTextColor="#94a3b8"
                  />
                </View>
              </View>
            </View>

            <View style={{ height: 20 }} />
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={loading}>
              {loading
                ? <ActivityIndicator color="#fff" />
                : (
                  <>
                    <Ionicons name={task ? 'checkmark-done-outline' : 'save-outline'} size={18} color="#fff" />
                    <Text style={styles.submitBtnText}>{task ? 'Update Task' : 'Save Task'}</Text>
                  </>
                )
              }
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 32, borderTopRightRadius: 32, maxHeight: '92%' },
  handleBar: { width: 40, height: 4, backgroundColor: '#e2e8f0', borderRadius: 2, alignSelf: 'center', marginTop: 12 },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 16, borderBottomWidth: 1, borderColor: '#f1f5f9' },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: '#1e293b' },
  closeBtn: { padding: 4 },
  body: { paddingHorizontal: 24, paddingTop: 20 },
  inputGroup: { marginBottom: 22 },
  label: { fontSize: 12, fontWeight: '700', color: '#64748b', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5 },
  emptyChipMsg: { fontSize: 13, color: '#cbd5e1', fontStyle: 'italic' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { backgroundColor: '#f1f5f9', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, borderWidth: 1.5, borderColor: '#e2e8f0' },
  chipActive: { backgroundColor: '#4f46e5', borderColor: '#4f46e5' },
  chipText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  chipTextActive: { color: '#fff' },
  input: { backgroundColor: '#f8fafc', borderWidth: 1.5, borderColor: '#e2e8f0', borderRadius: 14, padding: 14, fontSize: 15, color: '#1e293b' },
  textArea: { height: 100, textAlignVertical: 'top' },
  row: { flexDirection: 'row' },
  inputWithIcon: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f8fafc', borderWidth: 1.5, borderColor: '#e2e8f0', borderRadius: 14, paddingHorizontal: 12, height: 50 },
  rowInput: { flex: 1, fontSize: 14, color: '#1e293b' },
  footer: { flexDirection: 'row', paddingHorizontal: 24, paddingVertical: 20, paddingBottom: Platform.OS === 'ios' ? 34 : 20, gap: 12, borderTopWidth: 1, borderColor: '#f1f5f9' },
  cancelBtn: { flex: 1, height: 52, justifyContent: 'center', alignItems: 'center', borderRadius: 14, backgroundColor: '#f1f5f9' },
  cancelBtnText: { color: '#64748b', fontWeight: '700', fontSize: 15 },
  submitBtn: { flex: 2, flexDirection: 'row', height: 52, justifyContent: 'center', alignItems: 'center', borderRadius: 14, backgroundColor: '#4f46e5', gap: 8, shadowColor: '#4f46e5', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  submitBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});

export default AddTaskModal;
