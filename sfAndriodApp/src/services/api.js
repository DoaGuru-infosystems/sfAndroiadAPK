import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = 'https://sf.doaguru.com/api/';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor to add user data to headers if needed or handle global errors
api.interceptors.request.use(
  async (config) => {
    const user = await AsyncStorage.getItem('user');
    if (user) {
      // In this specific app, the user data is stored as a JSON string
      // The API doesn't seem to use a Bearer token in the web app, but we can add logic here if it changes.
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export const authService = {
  login: (emailId, password) => api.post('login', { emailId, password }),
  adminLogin: (emailId, password) => api.post('admin-login', { emailId, password }),
};

export const taskService = {
  fetchTasks: (date) => api.get('fetch-data', { params: { date } }),
  addTask: (data) => api.post('add-data', data),
  updateTask: (data) => api.post('update-task', data),
  deleteTask: (id) => api.post('delete-task', { id }),
  getUserAllTasks: (userId) => api.get(`getUserTasks/${userId}`),
};

export const attendanceService = {
  checkIn: (formData) => api.post('checkInAttend', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  checkOut: (formData) => api.put('checkOutAttend', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  getCheckInStatus: (userId) => api.get(`getCheckInByUser/${userId}`),
  getMonthlyAttendance: (userId, month, year) => api.get(`getCheckInByUserIdOnly/${userId}/${month}/${year}`),
  getBackdateRequests: (userId) => api.get(`getAllBackDateRequestBYId/${userId}`),
  deleteBackdateRequest: (id) => api.delete(`deleteBackDateRequest/${id}`),
  submitBackdateRequest: (data) => api.post('addBackDateRequest', data),
};

export const employeeService = {
  getProjects: () => api.get('projects'),
  getProjectById: (userId) => api.get(`getProject/${userId}`),
  getCategoryList: (projectId) => api.get(`category-list?projects_id=${projectId}`),
  getSubCategoryList: (categoryId) => api.get(`sub-category-list?category_id=${categoryId}`),
  getLeaveStatus: (userId) => api.get(`getEmployeeTodaysLeavesByUserId/${userId}`),
  getEmployeeProfile: (userId) => api.get(`getEmployee/${userId}`),
};

export const appService = {
  getLatestVersion: () => api.get('app-version'), // Assumes endpoint exists or maps to a JSON
};

export const notificationService = {
  getNotifications: (userId) => api.get(`employee-notifications/${userId}`),
  markAsRead: (id) => api.put(`employee-notifications/mark-read/${id}`),
};

export const leaveService = {
  getMonthlyLeaves: (userId, month, year) => api.get(`getMonthlyEmployeeLeavesByUserId/${userId}/${month}/${year}`),
  applyForLeave: (data) => api.post('applyForLeaves', data),
  getHolidaysCurrentYear: () => api.get('getAllHolidaysCurrentYear'),
  getHolidaysByMonthYear: (month, year) => api.get(`getHolidaysByMonthYear/${month}/${year}`),
};

export default api;
