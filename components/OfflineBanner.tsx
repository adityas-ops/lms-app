import NetInfo from "@react-native-community/netinfo";
import React, { useEffect, useState } from "react";
import { Text, View } from "react-native";

export function OfflineBanner() {
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    const unsub = NetInfo.addEventListener((state) => {
      setIsOffline(!(state.isConnected && state.isInternetReachable !== false));
    });
    return () => unsub();
  }, []);

  if (!isOffline) return null;

  return (
    <View className="bg-red-500 px-4 py-2">
      <Text className="text-center text-xs font-semibold text-white font-inter">
        You&apos;re offline · some features may not work
      </Text>
    </View>
  );
}
