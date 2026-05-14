import React, { useState } from 'react';
import { 
  View, Text, TextInput, TouchableOpacity, StyleSheet, 
  Image, KeyboardAvoidingView, Platform, ScrollView,
  ActivityIndicator, Alert
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/api';
import Toast from 'react-native-toast-message';
import { Ionicons } from '@expo/vector-icons';

const LoginScreen = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [isAdminLogin, setIsAdminLogin] = useState(false);
  const [showPass, setShowPass] = useState(false);
  
  const { login } = useAuth();

  const handleLogin = async () => {
    if (!email || !password) {
      Toast.show({ type: 'error', text1: 'Required Fields', text2: 'Please enter both email and password.' });
      return;
    }
    setLoading(true);
    try {
      const response = isAdminLogin
        ? await authService.adminLogin(email, password)
        : await authService.login(email, password);

      if (response.data && response.data.user) {
        await login(response.data.user);
        Toast.show({ type: 'success', text1: 'Login Successful', text2: response.data.message || 'Welcome back!' });
      } else {
        Alert.alert('Login Failed', response.data.message || 'Invalid credentials');
      }
    } catch (error) {
      const msg = error.response?.data?.message || 'Something went wrong. Please try again.';
      Alert.alert('Login Error', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">

        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <Ionicons name="briefcase" size={48} color="#4f46e5" />
          </View>
          <Text style={styles.title}>SF Task Management</Text>
          <Text style={styles.subtitle}>Sign in to continue</Text>
        </View>

        {/* Mode Toggle */}
        <View style={styles.modeToggleRow}>
          <TouchableOpacity
            style={[styles.modeBtn, !isAdminLogin && styles.modeBtnActive]}
            onPress={() => setIsAdminLogin(false)}
          >
            <Ionicons name="person-outline" size={16} color={!isAdminLogin ? '#fff' : '#94a3b8'} />
            <Text style={[styles.modeBtnText, !isAdminLogin && styles.modeBtnTextActive]}>Employee</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modeBtn, isAdminLogin && styles.modeBtnActive]}
            onPress={() => setIsAdminLogin(true)}
          >
            <Ionicons name="shield-checkmark-outline" size={16} color={isAdminLogin ? '#fff' : '#94a3b8'} />
            <Text style={[styles.modeBtnText, isAdminLogin && styles.modeBtnTextActive]}>Admin</Text>
          </TouchableOpacity>
        </View>

        {/* Form */}
        <View style={styles.form}>
          <View style={styles.inputContainer}>
            <Ionicons name="mail-outline" size={20} color="#94a3b8" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Email / Username"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholderTextColor="#94a3b8"
            />
          </View>

          <View style={styles.inputContainer}>
            <Ionicons name="lock-closed-outline" size={20} color="#94a3b8" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPass}
              placeholderTextColor="#94a3b8"
            />
            <TouchableOpacity onPress={() => setShowPass(!showPass)} style={styles.eyeIcon}>
              <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={20} color="#94a3b8" />
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.loginButton} onPress={handleLogin} disabled={loading} activeOpacity={0.85}>
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="log-in-outline" size={20} color="#fff" />
                <Text style={styles.loginButtonText}>Sign In</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Not a member? </Text>
          <Text style={styles.linkText}>Contact Admin</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  scrollContent: { flexGrow: 1, justifyContent: 'center', padding: 28 },
  header: { alignItems: 'center', marginBottom: 36 },
  logoContainer: {
    width: 96, height: 96, backgroundColor: '#eef2ff', borderRadius: 28,
    justifyContent: 'center', alignItems: 'center', marginBottom: 16,
    shadowColor: '#4f46e5', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15, shadowRadius: 12, elevation: 4,
  },
  title: { fontSize: 26, fontWeight: '800', color: '#1e293b', marginBottom: 6 },
  subtitle: { fontSize: 14, color: '#64748b' },
  modeToggleRow: {
    flexDirection: 'row', backgroundColor: '#f1f5f9', borderRadius: 14,
    padding: 4, marginBottom: 28,
  },
  modeBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 10, borderRadius: 10, gap: 6,
  },
  modeBtnActive: { backgroundColor: '#4f46e5' },
  modeBtnText: { fontSize: 14, fontWeight: '600', color: '#94a3b8' },
  modeBtnTextActive: { color: '#fff' },
  form: { marginBottom: 28 },
  inputContainer: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#f8fafc',
    borderRadius: 14, marginBottom: 16, paddingHorizontal: 14,
    borderWidth: 1.5, borderColor: '#e2e8f0',
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, height: 52, color: '#1e293b', fontSize: 15 },
  eyeIcon: { padding: 4 },
  loginButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#4f46e5', height: 54, borderRadius: 14, gap: 10,
    marginTop: 4, shadowColor: '#4f46e5', shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3, shadowRadius: 16, elevation: 6,
  },
  loginButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 'auto' },
  footerText: { color: '#64748b' },
  linkText: { color: '#4f46e5', fontWeight: '700' },
});

export default LoginScreen;
