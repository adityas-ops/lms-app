import { useToast } from "@/components/Toast";
import { useAuthStore } from "@/store/authStore";
import { Ionicons } from "@expo/vector-icons";
import { Link, useFocusEffect } from "expo-router";
import React, { useState, useCallback } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function LoginScreen() {
  const login = useAuthStore((s) => s.login);
  const loading = useAuthStore((s) => s.loading);
  const error = useAuthStore((s) => s.error);
  const setError = useAuthStore((s) => s.setError);
  const toast = useToast();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      setError(null);
      setLocalError(null);
    }, [setError])
  );

  const canSubmit = username.trim().length > 0 && password.length > 0;

  const handleSubmit = async () => {
    setError(null);
    setLocalError(null);
    if (!canSubmit) {
      setLocalError("Enter username and password.");
      return;
    }
    const ok = await login(username.trim(), password);
    if (ok) toast.success("Welcome back!");
    else toast.error("Login failed");
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={["top"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, paddingBottom: 32 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="px-6 pt-8">
            <View className="mb-8 h-16 w-16 items-center justify-center rounded-2xl bg-primary-600">
              <Ionicons name="school" size={32} color="#fff" />
            </View>
            <Text className="font-display-bold text-3xl text-ink-900">
              Welcome back
            </Text>
            <Text className="mt-2 font-inter text-base text-ink-500">
              Sign in to continue your learning journey.
            </Text>
          </View>

          <View className="mt-8 px-6">
            <View className="mb-4">
              <Text className="mb-2 font-inter-medium text-sm text-ink-700">
                Username
              </Text>
              <View className="h-14 flex-row items-center rounded-2xl border border-ink-200 bg-ink-50 px-4">
                <Ionicons name="person-outline" size={18} color="#64748B" />
                <TextInput
                  value={username}
                  onChangeText={setUsername}
                  autoCapitalize="none"
                  autoCorrect={false}
                  placeholder="Enter your username"
                  placeholderTextColor="#94A3B8"
                  className="ml-3 flex-1 font-inter text-[16px] text-ink-900"
                />
              </View>
            </View>

            <View className="mb-2">
              <Text className="mb-2 font-inter-medium text-sm text-ink-700">
                Password
              </Text>
              <View className="h-14 flex-row items-center rounded-2xl border border-ink-200 bg-ink-50 px-4">
                <Ionicons
                  name="lock-closed-outline"
                  size={18}
                  color="#64748B"
                />
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  placeholder="Enter password"
                  placeholderTextColor="#94A3B8"
                  className="ml-3 flex-1 font-inter text-[16px] text-ink-900"
                />
                <Pressable
                  onPress={() => setShowPassword((v) => !v)}
                  hitSlop={12}
                >
                  <Ionicons
                    name={showPassword ? "eye-off-outline" : "eye-outline"}
                    size={18}
                    color="#64748B"
                  />
                </Pressable>
              </View>
            </View>

            {(error || localError) && (
              <View className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2">
                <Text className="font-inter text-sm text-red-600">
                  {localError ?? error}
                </Text>
              </View>
            )}

            <Pressable
              onPress={handleSubmit}
              disabled={loading}
              accessibilityRole="button"
              accessibilityLabel="Sign in"
              accessibilityState={{ disabled: loading, busy: loading }}
              className={`mt-6 h-14 items-center justify-center rounded-2xl ${
                loading
                  ? "bg-primary-500/70"
                  : "bg-primary-600 active:bg-primary-700"
              }`}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text className="font-inter-semibold text-base text-white">
                  Sign in
                </Text>
              )}
            </Pressable>

            <View className="mt-6 flex-row items-center justify-center">
              <Text className="font-inter text-sm text-ink-500">
                Don&apos;t have an account?{" "}
              </Text>
              <Link href="/auth/register" asChild>
                <Pressable>
                  <Text className="font-inter-semibold text-sm text-primary-600">
                    Create one
                  </Text>
                </Pressable>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
