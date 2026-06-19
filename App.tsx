import React, {useEffect, useRef, useState, useCallback} from 'react';
import {
  SafeAreaView,
  StyleSheet,
  BackHandler,
  ToastAndroid,
  Modal,
  View,
  TouchableOpacity,
  Text,
  Platform,
  Alert,
} from 'react-native';
import {WebView} from 'react-native-webview';
import {WebViewMessageEvent, WebViewNavigation} from 'react-native-webview';
import BarcodeScan from './src/components/BarcodeScan';
import RNBluetoothClassic from 'react-native-bluetooth-classic';

//const INDEX_URL = 'http://192.168.211.230:8080/hyapp/index';
//const HOME_URL = 'http://192.168.211.230:8080/hyapp/main';

//const INDEX_URL = 'http://61.41.64.2:8080/hyapp/index';
//const HOME_URL = 'http://61.41.64.2:8080/hyapp/main';
//const INDEX_URL = 'http://tmsdev.eugenesonic.co.kr/hyapp/index';
//const HOME_URL = 'http://tmsdev.eugenesonic.co.kr/hyapp/main';


const INDEX_URL = 'https://sodis.eugenesonic.co.kr/hyapp/index';
const HOME_URL = 'http://sodis.eugenesonic.co.kr/hyapp/main';

function App(): React.JSX.Element {
  const webviewRef = useRef<WebView>(null);

  const [canGoBack, setCanGoBack] = useState(false);
  const [barcodeScannerVisible, setBarcodeScannerVisible] = useState(false);

  // 🔥 WebView 리마운트용 (히스토리 초기화)
  const [webViewKey, setWebViewKey] = useState(0);
  const [currentUrl, setCurrentUrl] = useState(INDEX_URL);

  // 안드로이드 뒤로 2번 종료용
  const exitTimer = useRef<number | null>(null);

  /** 📌 WebView → RN 메시지 */
  const handleWebMessage = (event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'requestBarcodeScan') {
        setBarcodeScannerVisible(true);
      }
    } catch (e) {
      console.log('메시지 파싱 오류:', e);
    }
  };

  /** 📌 바코드 스캔 완료 */
  const handleBarcodeScanned = (barcodeValue: string) => {
    webviewRef.current?.postMessage(
      JSON.stringify({type: 'barcode', value: barcodeValue}),
    );
    setBarcodeScannerVisible(false);
  };

  /** 🏠 홈 이동 + 히스토리 전체 삭제 */
  const goHomeAndClearHistory = useCallback(() => {
    setCanGoBack(false);
    setCurrentUrl(HOME_URL);
    setWebViewKey(k => k + 1); // 🔥 히스토리 초기화
  }, []);

  /** 📌 Android 물리 뒤로 버튼 */
  const handleBackPress = useCallback(() => {
    // 1) 스캔 모달 닫기
    if (barcodeScannerVisible) {
      setBarcodeScannerVisible(false);
      return true;
    }

    // 2) WebView 뒤로가기
    if (canGoBack && webviewRef.current) {
      webviewRef.current.goBack();
      return true;
    }

    // 3) 메인 화면 → 2번 눌러 종료
    if (Platform.OS !== 'android') return false;

    if (exitTimer.current) {
      BackHandler.exitApp();
      return true;
    }

    ToastAndroid.show('한 번 더 누르면 앱이 종료됩니다.', ToastAndroid.SHORT);
    exitTimer.current = setTimeout(() => {
      exitTimer.current = null;
    }, 2000) as unknown as number;

    return true;
  }, [barcodeScannerVisible, canGoBack]);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener(
      'hardwareBackPress',
      handleBackPress,
    );
    return () => sub.remove();
  }, [handleBackPress]);

  return (
    <SafeAreaView style={styles.container}>
      {/* 🌐 WebView */}
      <WebView
        key={webViewKey}
        ref={webviewRef}
        source={{uri: currentUrl}}
        style={{flex: 1}}
        onNavigationStateChange={(nav: WebViewNavigation) =>
          setCanGoBack(!!nav.canGoBack)
        }
        onMessage={handleWebMessage}
        javaScriptEnabled
        domStorageEnabled
      />

      {/* 🏠 하단 홈 버튼 (잘림 방지) */}
      <View style={styles.bottomArea}>
        <TouchableOpacity
          style={styles.homeButton}
          activeOpacity={0.85}
          onPress={goHomeAndClearHistory}>
          <Text style={styles.homeText}>⌂ 홈</Text>
        </TouchableOpacity>
      </View>

      {/* 📷 바코드 스캔 */}
      <Modal
        visible={barcodeScannerVisible}
        animationType="slide"
        onRequestClose={() => {
          Alert.alert(
            '스캔 취소',
            '스캔을 취소하시겠습니까?',
            [
              {text: '아니오', style: 'cancel'},
              {
                text: '예',
                style: 'destructive',
                onPress: () => setBarcodeScannerVisible(false),
              },
            ],
            {cancelable: true},
          );
        }}>
        <BarcodeScan
          onScanned={handleBarcodeScanned}
          onClose={() => setBarcodeScannerVisible(false)}
        />
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#fff'},

  /** ✅ SafeArea 포함 하단 영역 */
  bottomArea: {
    paddingHorizontal: 16,
    paddingTop: 5,
    paddingBottom: 2, // 🔥 하단 잘림 방지 핵심
    borderTopWidth: 1,
    borderTopColor: '#eee',
    backgroundColor: '#fff',
  },

  /** ✅ 홈 버튼 */
  homeButton: {
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',

    // iOS shadow
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 4,
    shadowOffset: {width: 0, height: 2},

    // Android shadow
    elevation: 2,
  },
  homeText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});

export default App;
