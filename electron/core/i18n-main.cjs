'use strict';
/*
 * Переводы строк главного процесса Electron (трей, системные диалоги, окно входа Microsoft).
 * Интерфейс переводится в src/lib/i18n.ts; здесь — только то, что рисует сам Electron.
 */

const SUPPORTED = ['ru', 'en', 'fr', 'de', 'es', 'pt-BR', 'pt-PT', 'it', 'pl', 'uk', 'zh-CN', 'zh-TW', 'ja', 'ko', 'tr', 'ar', 'hi', 'nl'];

const S = {
  ru: { trayShow: 'Показать Neo Launcher', trayKill: 'Закрыть игру', trayQuit: 'Выход', pickJava: 'Выберите java / javaw', msTitle: 'Вход в аккаунт Microsoft', notBuiltTitle: 'Интерфейс не собран', notBuiltText: 'Выполните <code>npm run build</code> и запустите лаунчер снова (или используйте <code>npm run app</code>).' },
  en: { trayShow: 'Show Neo Launcher', trayKill: 'Close game', trayQuit: 'Quit', pickJava: 'Select java / javaw', msTitle: 'Sign in with Microsoft', notBuiltTitle: 'Interface is not built', notBuiltText: 'Run <code>npm run build</code> and start the launcher again (or use <code>npm run app</code>).' },
  fr: { trayShow: 'Afficher Neo Launcher', trayKill: 'Fermer le jeu', trayQuit: 'Quitter', pickJava: 'Sélectionnez java / javaw', msTitle: 'Connexion avec Microsoft', notBuiltTitle: "L'interface n'est pas compilée", notBuiltText: 'Exécutez <code>npm run build</code> puis relancez le lanceur (ou utilisez <code>npm run app</code>).' },
  de: { trayShow: 'Neo Launcher anzeigen', trayKill: 'Spiel schließen', trayQuit: 'Beenden', pickJava: 'java / javaw auswählen', msTitle: 'Mit Microsoft anmelden', notBuiltTitle: 'Oberfläche ist nicht gebaut', notBuiltText: 'Führe <code>npm run build</code> aus und starte den Launcher erneut (oder nutze <code>npm run app</code>).' },
  es: { trayShow: 'Mostrar Neo Launcher', trayKill: 'Cerrar el juego', trayQuit: 'Salir', pickJava: 'Selecciona java / javaw', msTitle: 'Iniciar sesión con Microsoft', notBuiltTitle: 'La interfaz no está compilada', notBuiltText: 'Ejecuta <code>npm run build</code> y vuelve a iniciar el launcher (o usa <code>npm run app</code>).' },
  'pt-BR': { trayShow: 'Mostrar Neo Launcher', trayKill: 'Fechar o jogo', trayQuit: 'Sair', pickJava: 'Selecione java / javaw', msTitle: 'Entrar com a Microsoft', notBuiltTitle: 'A interface não foi compilada', notBuiltText: 'Execute <code>npm run build</code> e abra o launcher novamente (ou use <code>npm run app</code>).' },
  'pt-PT': { trayShow: 'Mostrar Neo Launcher', trayKill: 'Fechar o jogo', trayQuit: 'Sair', pickJava: 'Selecione java / javaw', msTitle: 'Iniciar sessão com a Microsoft', notBuiltTitle: 'A interface não está compilada', notBuiltText: 'Execute <code>npm run build</code> e volte a abrir o launcher (ou utilize <code>npm run app</code>).' },
  it: { trayShow: 'Mostra Neo Launcher', trayKill: 'Chiudi il gioco', trayQuit: 'Esci', pickJava: 'Seleziona java / javaw', msTitle: 'Accedi con Microsoft', notBuiltTitle: "L'interfaccia non è compilata", notBuiltText: 'Esegui <code>npm run build</code> e riavvia il launcher (oppure usa <code>npm run app</code>).' },
  pl: { trayShow: 'Pokaż Neo Launcher', trayKill: 'Zamknij grę', trayQuit: 'Zakończ', pickJava: 'Wybierz java / javaw', msTitle: 'Logowanie przez Microsoft', notBuiltTitle: 'Interfejs nie jest zbudowany', notBuiltText: 'Uruchom <code>npm run build</code> i włącz launcher ponownie (lub użyj <code>npm run app</code>).' },
  uk: { trayShow: 'Показати Neo Launcher', trayKill: 'Закрити гру', trayQuit: 'Вихід', pickJava: 'Виберіть java / javaw', msTitle: 'Вхід в обліковий запис Microsoft', notBuiltTitle: 'Інтерфейс не зібрано', notBuiltText: 'Виконайте <code>npm run build</code> і запустіть лаунчер знову (або скористайтеся <code>npm run app</code>).' },
  'zh-CN': { trayShow: '显示 Neo Launcher', trayKill: '关闭游戏', trayQuit: '退出', pickJava: '选择 java / javaw', msTitle: '使用 Microsoft 登录', notBuiltTitle: '界面尚未构建', notBuiltText: '请运行 <code>npm run build</code> 后重新启动启动器（或使用 <code>npm run app</code>）。' },
  'zh-TW': { trayShow: '顯示 Neo Launcher', trayKill: '關閉遊戲', trayQuit: '結束', pickJava: '選擇 java / javaw', msTitle: '使用 Microsoft 登入', notBuiltTitle: '介面尚未建置', notBuiltText: '請執行 <code>npm run build</code> 後重新啟動啟動器（或使用 <code>npm run app</code>）。' },
  ja: { trayShow: 'Neo Launcher を表示', trayKill: 'ゲームを終了', trayQuit: '終了', pickJava: 'java / javaw を選択', msTitle: 'Microsoft でサインイン', notBuiltTitle: 'インターフェースがビルドされていません', notBuiltText: '<code>npm run build</code> を実行してからランチャーを再起動してください（または <code>npm run app</code> を使用）。' },
  ko: { trayShow: 'Neo Launcher 표시', trayKill: '게임 종료', trayQuit: '끝내기', pickJava: 'java / javaw 선택', msTitle: 'Microsoft로 로그인', notBuiltTitle: '인터페이스가 빌드되지 않았습니다', notBuiltText: '<code>npm run build</code>를 실행한 뒤 런처를 다시 시작하세요(또는 <code>npm run app</code> 사용).' },
  tr: { trayShow: "Neo Launcher'ı göster", trayKill: 'Oyunu kapat', trayQuit: 'Çıkış', pickJava: 'java / javaw seçin', msTitle: 'Microsoft ile oturum aç', notBuiltTitle: 'Arayüz derlenmemiş', notBuiltText: '<code>npm run build</code> komutunu çalıştırıp başlatıcıyı yeniden açın (veya <code>npm run app</code> kullanın).' },
  ar: { trayShow: 'إظهار Neo Launcher', trayKill: 'إغلاق اللعبة', trayQuit: 'خروج', pickJava: 'اختر java / javaw', msTitle: 'تسجيل الدخول باستخدام Microsoft', notBuiltTitle: 'لم يتم بناء الواجهة', notBuiltText: 'نفّذ <code>npm run build</code> ثم شغّل المشغّل مرة أخرى (أو استخدم <code>npm run app</code>).' },
  hi: { trayShow: 'Neo Launcher दिखाएँ', trayKill: 'गेम बंद करें', trayQuit: 'बाहर निकलें', pickJava: 'java / javaw चुनें', msTitle: 'Microsoft से साइन इन करें', notBuiltTitle: 'इंटरफ़ेस बिल्ड नहीं हुआ है', notBuiltText: '<code>npm run build</code> चलाएँ और लॉन्चर फिर से शुरू करें (या <code>npm run app</code> का उपयोग करें)।' },
  nl: { trayShow: 'Neo Launcher tonen', trayKill: 'Spel sluiten', trayQuit: 'Afsluiten', pickJava: 'Selecteer java / javaw', msTitle: 'Aanmelden met Microsoft', notBuiltTitle: 'Interface is niet gebouwd', notBuiltText: 'Voer <code>npm run build</code> uit en start de launcher opnieuw (of gebruik <code>npm run app</code>).' },
};

/** Подбор одного из 18 поддерживаемых языков по системной локали */
function fromSystem(tag) {
  const t = String(tag || '').replace('_', '-').toLowerCase();
  if (!t) return null;
  if (t.startsWith('zh')) return /hant|tw|hk|mo/.test(t) ? 'zh-TW' : 'zh-CN';
  if (t.startsWith('pt')) return /-br/.test(t) ? 'pt-BR' : 'pt-PT';
  const base = t.split('-')[0];
  if (base === 'be') return 'ru';
  return SUPPORTED.find((x) => x.toLowerCase() === base) || null;
}

function resolve(setting, systemLocale) {
  if (setting && setting !== 'auto' && S[setting]) return setting;
  return fromSystem(systemLocale) || 'en';
}

function t(lang, key) {
  return (S[lang] && S[lang][key]) || S.en[key] || key;
}

const isRtl = (lang) => lang === 'ar';

module.exports = { t, resolve, fromSystem, isRtl, SUPPORTED };
