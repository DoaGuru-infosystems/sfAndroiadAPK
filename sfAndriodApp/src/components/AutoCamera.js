import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, Dimensions } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

const AutoCamera = ({ visible, onClose, onCapture }) => {
  const [permission, requestPermission] = useCameraPermissions();
  const [isCapturing, setIsCapturing] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const cameraRef = useRef(null);

  useEffect(() => {
    if (visible) {
      setIsCapturing(false);
      setIsReady(false);
      if (!permission?.granted) {
        requestPermission();
      }
    }
  }, [visible, permission]);

  const takePicture = async () => {
    if (cameraRef.current && !isCapturing) {
      try {
        setIsCapturing(true);
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.5,
          base64: false,
        });
        // Introduce a slight delay so the user understands the photo was taken
        setTimeout(() => {
          onCapture(photo);
        }, 300);
      } catch (error) {
        console.error('Failed to take picture:', error);
        setIsCapturing(false);
        onClose();
      }
    }
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.header}>
          <Text style={styles.headerText}>Face Verification</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={28} color="#fff" />
          </TouchableOpacity>
        </View>

        {(!permission || !permission.granted) ? (
          <View style={styles.permissionBox}>
            <Text style={styles.textCenter}>We need camera permission for attendance.</Text>
            <TouchableOpacity style={styles.btn} onPress={requestPermission}>
              <Text style={styles.btnText}>Grant Permission</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.cameraWrapper}>
            <Text style={styles.instruction}>Please align your face in the box.</Text>
            
            <View style={styles.cameraBox}>
              <CameraView
                ref={cameraRef}
                style={styles.camera}
                facing="front"
                onCameraReady={() => setIsReady(true)}
              />
            </View>

            <TouchableOpacity 
              style={[styles.captureBtn, isCapturing && { opacity: 0.7 }]} 
              onPress={takePicture}
              disabled={isCapturing || !isReady}
            >
              <Ionicons name="camera" size={24} color="#fff" />
              <Text style={styles.captureBtnText}>
                {isCapturing ? 'Capturing...' : 'Capture Selfie'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    position: 'absolute',
    top: 50,
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
  },
  closeBtn: {
    position: 'absolute',
    right: 20,
    padding: 8,
  },
  cameraWrapper: {
    alignItems: 'center',
    width: '100%',
  },
  instruction: {
    color: '#fff',
    marginBottom: 24,
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  cameraBox: {
    width: width * 0.75,
    height: width * 0.75,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 4,
    borderColor: '#4f46e5',
    backgroundColor: '#1e293b',
  },
  camera: {
    flex: 1,
  },
  captureBtn: {
    marginTop: 40,
    backgroundColor: '#4f46e5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 6,
  },
  captureBtnText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
  },
  permissionBox: {
    backgroundColor: '#fff',
    padding: 24,
    borderRadius: 20,
    alignItems: 'center',
    width: '80%',
  },
  textCenter: {
    textAlign: 'center',
    marginBottom: 16,
    fontSize: 16,
    color: '#333',
  },
  btn: {
    backgroundColor: '#4f46e5',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
  },
  btnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
});

export default AutoCamera;
