import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Animated, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

type ToastType = "success" | "error" | "info";

interface ToastItem {
  id: number;
  type: ToastType;
  message: string;
}

interface ToastContextValue {
  show: (message: string, type?: ToastType) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
}

const TYPE_META: Record<
  ToastType,
  { icon: keyof typeof Ionicons.glyphMap; bg: string; iconBg: string; color: string }
> = {
  success: {
    icon: "checkmark-circle",
    bg: "bg-white",
    iconBg: "bg-emerald-100",
    color: "#10B981",
  },
  error: {
    icon: "alert-circle",
    bg: "bg-white",
    iconBg: "bg-red-100",
    color: "#EF4444",
  },
  info: {
    icon: "information-circle",
    bg: "bg-white",
    iconBg: "bg-primary-100",
    color: "#4F46E5",
  },
};

function ToastRow({
  item,
  onDismiss,
}: {
  item: ToastItem;
  onDismiss: (id: number) => void;
}) {
  const translate = useRef(new Animated.Value(-20)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const meta = TYPE_META[item.type];

  useEffect(() => {
    Animated.parallel([
      Animated.timing(translate, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(translate, {
          toValue: -20,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start(() => onDismiss(item.id));
    }, 2200);

    return () => clearTimeout(timer);
  }, [item.id, onDismiss, opacity, translate]);

  return (
    <Animated.View
      style={{
        transform: [{ translateY: translate }],
        opacity,
      }}
      className="mx-4 mb-2"
    >
      <Pressable
        onPress={() => onDismiss(item.id)}
        className={`flex-row items-center rounded-2xl ${meta.bg} px-4 py-3`}
        style={{
          shadowColor: "#0F172A",
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.12,
          shadowRadius: 16,
          elevation: 6,
        }}
      >
        <View
          className={`mr-3 h-9 w-9 items-center justify-center rounded-full ${meta.iconBg}`}
        >
          <Ionicons name={meta.icon} size={18} color={meta.color} />
        </View>
        <Text
          className="flex-1 font-inter-medium text-sm text-ink-900"
          numberOfLines={2}
        >
          {item.message}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const idRef = useRef(0);

  const remove = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const show = useCallback((message: string, type: ToastType = "success") => {
    idRef.current += 1;
    const item = { id: idRef.current, type, message };
    setToasts((prev) => [...prev.slice(-2), item]);
  }, []);

  const value: ToastContextValue = {
    show,
    success: (m) => show(m, "success"),
    error: (m) => show(m, "error"),
    info: (m) => show(m, "info"),
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <SafeAreaView
        edges={["top"]}
        pointerEvents="box-none"
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
        }}
      >
        <View pointerEvents="box-none" className="pt-2">
          {toasts.map((t) => (
            <ToastRow key={t.id} item={t} onDismiss={remove} />
          ))}
        </View>
      </SafeAreaView>
    </ToastContext.Provider>
  );
}
