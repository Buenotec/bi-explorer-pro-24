
import React, { useState, createContext, useContext, useEffect } from 'react';
import { HashRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Layout } from './components/Layout';
import { Dashboard } from './views/Dashboard';
import { Admin } from './views/Admin';
import { Governance } from './views/Governance';
import { ReportView } from './views/ReportView';
import { AppsView } from './views/AppsView';
import { ReportsView } from './views/ReportsView';
import { INITIAL_CONFIG, MOCK_REPORTS, MOCK_USER, MOCK_USERS } from './constants';
import { TenantConfig, Report, User, Notification } from './types';
import { auth, db, doc, setDoc, onSnapshot, onAuthStateChanged, isFirebaseConfigured } from './services/firebase';

interface AppContextType {
  config: TenantConfig;
  setConfig: (c: TenantConfig) => Promise<boolean>;
  reports: Report[];
  setReports: (r: Report[] | ((prev: Report[]) => Report[])) => Promise<boolean>;
  currentUser: User;
  setCurrentUser: (u: User) => Promise<boolean>;
  users: User[];
  setUsers: (u: User[] | ((prev: User[]) => User[])) => Promise<boolean>;
  loading: boolean;
  firebaseUser: any;
  isFirebaseConfigured: boolean;
  isSyncing: boolean;
  notifications: Notification[];
  addNotification: (n: Omit<Notification, 'id' | 'time'>) => void;
  clearNotifications: () => void;
  incrementReportAccess: (reportId: string) => void;
  logs: any[];
  setLogs: (l: any[] | ((prev: any[]) => any[])) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};

const AnimatedRoutes = () => {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      {/* @ts-ignore */}
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<PageWrapper><Dashboard /></PageWrapper>} />
        <Route path="/relatorios" element={<PageWrapper><ReportsView /></PageWrapper>} />
        <Route path="/apps" element={<PageWrapper><AppsView /></PageWrapper>} />
        <Route path="/administracao" element={<PageWrapper><Admin /></PageWrapper>} />
        <Route path="/governanca" element={<PageWrapper><Governance /></PageWrapper>} />
        <Route path="/visualizar/:id" element={<PageWrapper><ReportView /></PageWrapper>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  );
};

const PageWrapper = ({ children }: { children: React.ReactNode }) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -10 }}
    transition={{ duration: 0.3, ease: "easeOut" }}
    className="h-full"
  >
    {children}
  </motion.div>
);

const App: React.FC = () => {
  const [config, setConfig] = useState<TenantConfig>(() => {
    try {
      const saved = localStorage.getItem('bi_config');
      return saved ? JSON.parse(saved) : INITIAL_CONFIG;
    } catch (e) {
      console.error("Error parsing config:", e);
      return INITIAL_CONFIG;
    }
  });
  const [reports, setReports] = useState<Report[]>(() => {
    try {
      const saved = localStorage.getItem('bi_reports');
      return saved ? JSON.parse(saved) : MOCK_REPORTS;
    } catch (e) {
      console.error("Error parsing reports:", e);
      return MOCK_REPORTS;
    }
  });
  const [currentUser, setCurrentUser] = useState<User>(MOCK_USER);
  const [users, setUsers] = useState<User[]>(MOCK_USERS);
  const [loading, setLoading] = useState(true);

  // Safety timeout for loading state
  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
    }, 2000); // Reduced to 2 seconds for better UX
    return () => clearTimeout(timer);
  }, []);
  const [isSyncing, setIsSyncing] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<any>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
    const [logs, setLogs] = useState<any[]>(() => {
      const saved = localStorage.getItem('bi_audit_logs');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            // Deduplicate by ID to prevent key errors from legacy data
            const seen = new Set();
            return parsed.filter(item => {
              if (!item.id || seen.has(item.id)) return false;
              seen.add(item.id);
              return true;
            });
          }
        } catch (e) {
          console.error("Error parsing logs:", e);
        }
      }
      return [
        { id: 1, user: 'Rodrigo Bueno', report: 'Acesso ao Sistema (Login)', time: 'Hoje, 08:00', duration: '-', status: 'SUCESSO', ip: '177.12.84.10', accessCount: 1, type: 'LOGIN' },
        { id: 2, user: 'Rodrigo Bueno', report: 'Performance Vendas', time: 'Hoje, 08:05', duration: '15 min', status: 'MFA VERIFICADO', ip: '177.12.84.10', accessCount: 1, type: 'REPORT' },
        { id: 3, user: 'Ana Silva', report: 'Acesso ao Sistema (Login)', time: 'Hoje, 09:00', duration: '-', status: 'SUCESSO', ip: '177.12.84.11', accessCount: 1, type: 'LOGIN' },
        { id: 4, user: 'Ana Silva', report: 'Logística', time: 'Hoje, 09:10', duration: '10 min', status: 'SUCESSO', ip: '177.12.84.11', accessCount: 1, type: 'REPORT' },
      ];
    });

  // Sync logs to localStorage with debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      localStorage.setItem('bi_audit_logs', JSON.stringify(logs));
    }, 1000);
    return () => clearTimeout(timer);
  }, [logs]);

  const addNotification = (n: Omit<Notification, 'id' | 'time'>) => {
    const newNotif: Notification = {
      ...n,
      id: crypto.randomUUID(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setNotifications(prev => [newNotif, ...prev].slice(0, 10));
  };

  const clearNotifications = () => setNotifications([]);

  useEffect(() => {
    document.documentElement.style.setProperty('--primary-color', config.primaryColor);
    document.documentElement.style.setProperty('--secondary-color', config.secondaryColor);
    localStorage.setItem('bi_config', JSON.stringify(config));

    // Update favicon
    if (config.faviconUrl) {
      let link: HTMLLinkElement | null = document.querySelector("link[rel~='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.getElementsByTagName('head')[0].appendChild(link);
      }
      link.href = config.faviconUrl;
    }
  }, [config]);

  useEffect(() => {
    localStorage.setItem('bi_reports', JSON.stringify(reports));
  }, [reports]);

  // Sync with Firebase Auth
  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      if (user) {
        // Add a login log
        const loginLog = {
          id: crypto.randomUUID(),
          user: user.displayName || user.email || 'Usuário',
          report: 'Acesso ao Sistema (Login)',
          time: 'Agora',
          duration: '-',
          status: 'SUCESSO',
          ip: '177.12.84.10',
          accessCount: 1,
          type: 'LOGIN'
        };
        setLogs(prev => [loginLog, ...prev].slice(0, 100));

        addNotification({
          title: 'Acesso Detectado',
          desc: `${user.displayName || user.email} entrou no sistema`,
          icon: 'ShieldCheck',
          color: 'sky'
        });
      } else {
        // Reset to defaults if logged out
        setConfig(INITIAL_CONFIG);
        setReports(MOCK_REPORTS);
        setUsers(MOCK_USERS);
        setCurrentUser(MOCK_USER);
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  // Sync Global Settings (Config, Reports, Users)
  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return;
    }

    const globalDocRef = doc(db, 'settings', 'global');
    
    const unsubscribe = onSnapshot(globalDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        
        // Use functional updates to avoid stale closures and unnecessary re-renders
        if (data.config) {
          setConfig(prev => JSON.stringify(data.config) !== JSON.stringify(prev) ? data.config : prev);
        }
        if (data.reports) {
          setReports(prev => JSON.stringify(data.reports) !== JSON.stringify(prev) ? data.reports : prev);
        }
        if (data.users) {
          setUsers(prev => JSON.stringify(data.users) !== JSON.stringify(prev) ? data.users : prev);
        }
      } else if (firebaseUser) {
        // Only initialize global settings if they don't exist AND we have an authenticated user
        // This prevents "insufficient permissions" errors for guests
        setDoc(globalDocRef, {
          config: INITIAL_CONFIG,
          reports: MOCK_REPORTS,
          users: MOCK_USERS
        }).catch(err => console.warn("Could not initialize global settings:", err));
      }
      setLoading(false);
    }, (error) => {
      // If we get a permission error, we just stay with local data
      if (error.code === 'permission-denied') {
        console.warn("Firestore: Acesso negado às configurações globais. Usando dados locais.");
      } else {
        console.error("Global sync error:", error);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [firebaseUser]); // Added firebaseUser to dependencies to retry initialization when logging in

  // Sync User Profile
  useEffect(() => {
    if (!firebaseUser || !isFirebaseConfigured) return;

    const userDocRef = doc(db, 'users', firebaseUser.uid);
    
    const unsubscribe = onSnapshot(userDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.profile) setCurrentUser(data.profile);
      } else {
        const initialProfile: User = {
          ...MOCK_USER,
          id: firebaseUser.uid,
          email: firebaseUser.email || MOCK_USER.email,
          name: firebaseUser.displayName || MOCK_USER.name,
          avatarUrl: firebaseUser.photoURL || MOCK_USER.avatarUrl
        };
        setDoc(userDocRef, { profile: initialProfile });
      }
    });

    return () => unsubscribe();
  }, [firebaseUser]);

  const sanitizeForFirestore = (data: any): any => {
    if (data === undefined) return null;
    if (data === null) return null;
    if (typeof data !== 'object') return data;
    if (Array.isArray(data)) {
      return data.map(item => sanitizeForFirestore(item)).filter(item => item !== undefined);
    }
    const sanitized: any = {};
    for (const key in data) {
      if (Object.prototype.hasOwnProperty.call(data, key)) {
        const value = sanitizeForFirestore(data[key]);
        if (value !== undefined) {
          sanitized[key] = value;
        }
      }
    }
    return sanitized;
  };

  const saveGlobal = async (newData: any): Promise<boolean> => {
    if (!isFirebaseConfigured) return false;
    if (!firebaseUser) {
      console.warn("Tentativa de salvar sem usuário autenticado no Firebase.");
      return false;
    }
    setIsSyncing(true);
    
    // Sanitize data for Firestore to avoid "invalid nested entity" errors
    const sanitizedData = sanitizeForFirestore(newData);
    
    // Create a promise that rejects after 10 seconds
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error("Timeout ao salvar dados no Firebase")), 10000)
    );

    try {
      const globalDocRef = doc(db, 'settings', 'global');
      // Race the setDoc against the timeout
      await Promise.race([
        setDoc(globalDocRef, sanitizedData, { merge: true }),
        timeoutPromise
      ]);
      return true;
    } catch (error) {
      console.error("Error saving global data:", error);
      addNotification({
        title: 'Erro de Sincronização',
        desc: 'Não foi possível salvar os dados no Firebase. Verifique sua conexão.',
        icon: 'ShieldAlert',
        color: 'rose'
      });
      return false;
    } finally {
      setIsSyncing(false);
    }
  };

  const saveUserProfile = async (profile: User): Promise<boolean> => {
    if (!firebaseUser || !isFirebaseConfigured) return false;
    setIsSyncing(true);
    try {
      const userDocRef = doc(db, 'users', firebaseUser.uid);
      await setDoc(userDocRef, { profile }, { merge: true });
      return true;
    } catch (error) {
      console.error("Error saving user profile:", error);
      return false;
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSetConfig = async (newConfig: TenantConfig) => {
    setConfig(newConfig);
    return await saveGlobal({ config: newConfig });
  };

  const handleSetReports = async (newReports: Report[] | ((prev: Report[]) => Report[])) => {
    const finalReports = typeof newReports === 'function' ? newReports(reports) : newReports;
    setReports(finalReports);
    return await saveGlobal({ reports: finalReports });
  };

  const handleSetUsers = async (newUsers: User[] | ((prev: User[]) => User[])) => {
    const finalUsers = typeof newUsers === 'function' ? newUsers(users) : newUsers;
    setUsers(finalUsers);
    return await saveGlobal({ users: finalUsers });
  };

  const handleSetCurrentUser = async (newUser: User) => {
    setCurrentUser(newUser);
    return await saveUserProfile(newUser);
  };

  const incrementReportAccess = async (reportId: string) => {
    setReports(prevReports => {
      const updatedReports = prevReports.map(r => 
        r.id === reportId ? { ...r, accessCount: (r.accessCount || 0) + 1 } : r
      );
      
      // Sync to Firebase if configured
      if (isFirebaseConfigured && firebaseUser) {
        saveGlobal({ reports: updatedReports });
      }
      
      return updatedReports;
    });
    
    // Update logs
    const reportName = reports.find(r => r.id === reportId)?.name || 'Relatório';
    const newLog = {
      id: crypto.randomUUID(),
      user: currentUser.name,
      report: reportName,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      duration: '1 min',
      status: 'MFA VERIFICADO',
      ip: '177.12.84.10',
      accessCount: 1,
      type: 'REPORT'
    };
    setLogs(prev => [newLog, ...prev].slice(0, 100));
  };

  // No longer blocking the UI with a full-screen loading state
  // We show the app immediately if we have initial/mock data
  const isDataReady = !!(config && reports && currentUser);

  return (
    <AppContext.Provider value={{ 
      config, setConfig: handleSetConfig, 
      reports, setReports: handleSetReports, 
      currentUser, setCurrentUser: handleSetCurrentUser,
      users, setUsers: handleSetUsers,
      loading,
      firebaseUser,
      isFirebaseConfigured,
      isSyncing,
      notifications,
      addNotification,
      clearNotifications,
      incrementReportAccess,
      logs,
      setLogs
    }}>
      <Router>
        <Layout>
          <AnimatedRoutes />
        </Layout>
      </Router>
    </AppContext.Provider>
  );
};

export default App;
