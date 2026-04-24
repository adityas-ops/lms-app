import React from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

interface Props {
  children: React.ReactNode;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error) {
    if (__DEV__) {
      console.error("[ErrorBoundary]", error);
    }
  }

  private reset = () => this.setState({ error: null });

  render() {
    if (this.state.error) {
      return (
        <View className="flex-1 items-center justify-center bg-white px-8">
          <View className="h-20 w-20 items-center justify-center rounded-full bg-red-50">
            <Ionicons name="warning-outline" size={36} color="#EF4444" />
          </View>
          <Text className="mt-4 font-display-bold text-lg text-ink-900">
            Something went wrong
          </Text>
          <Text className="mt-2 text-center font-inter text-sm text-ink-500">
            {this.state.error.message ||
              "An unexpected error occurred. Please try again."}
          </Text>
          <Pressable
            onPress={this.reset}
            accessibilityRole="button"
            accessibilityLabel="Try again"
            className="mt-6 rounded-2xl bg-primary-600 px-6 py-3 active:bg-primary-700"
          >
            <Text className="font-inter-semibold text-sm text-white">
              Try again
            </Text>
          </Pressable>
        </View>
      );
    }
    return this.props.children;
  }
}
