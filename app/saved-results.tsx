import { ScrollView, Text, View, TouchableOpacity, FlatList, ActivityIndicator, Linking } from "react-native";
import { useState, useEffect } from "react";
import { useRouter } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/hooks/use-auth";

export default function SavedResultsScreen() {
  const colors = useColors();
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const [savedResults, setSavedResults] = useState<any[]>([]);

  const getSavedQuery = trpc.results.getSaved.useQuery(
    { limit: 50 },
    { enabled: isAuthenticated }
  );

  const removeResultMutation = trpc.results.remove.useMutation({
    onSuccess: () => {
      getSavedQuery.refetch();
    },
  });

  useEffect(() => {
    if (getSavedQuery.data) {
      setSavedResults(getSavedQuery.data);
    }
  }, [getSavedQuery.data]);

  const handleRemove = (id: number) => {
    removeResultMutation.mutate({ id });
  };

  const handleResultPress = (url: string) => {
    Linking.openURL(url).catch(() => {
      console.error("Failed to open URL:", url);
    });
  };

  if (!isAuthenticated) {
    return (
      <ScreenContainer className="bg-background items-center justify-center">
        <View className="gap-4 items-center">
          <Text className="text-4xl">🔐</Text>
          <Text className="text-lg font-semibold text-foreground">Sign in to save results</Text>
          <TouchableOpacity
            onPress={() => router.push("/oauth/callback")}
            className="bg-primary px-6 py-3 rounded-full"
          >
            <Text className="text-background font-semibold">Sign In</Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    );
  }

  const renderResultItem = ({ item }: { item: any }) => (
    <View
      className="mb-4 p-4 rounded-lg border overflow-hidden"
      style={{ borderColor: colors.border, backgroundColor: colors.surface }}
    >
      <View className="gap-2">
        <View className="flex-row items-start justify-between gap-2">
          <View className="flex-1">
            <Text className="text-sm text-muted">{item.source}</Text>
            <TouchableOpacity onPress={() => handleResultPress(item.url)}>
              <Text className="text-base font-semibold text-primary" numberOfLines={2}>
                {item.title}
              </Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            onPress={() => handleRemove(item.id)}
            className="p-2"
          >
            <Text className="text-lg">✕</Text>
          </TouchableOpacity>
        </View>
        {item.snippet && (
          <Text className="text-sm text-muted" numberOfLines={2}>
            {item.snippet}
          </Text>
        )}
      </View>
    </View>
  );

  return (
    <ScreenContainer className="bg-background">
      <ScrollView showsVerticalScrollIndicator={false}>
        <View className="px-4 py-6 gap-4">
          {/* Header */}
          <View className="flex-row items-center justify-between">
            <View className="gap-1">
              <Text className="text-3xl font-bold text-foreground">Saved</Text>
              <Text className="text-sm text-muted">Your bookmarked results</Text>
            </View>
            <TouchableOpacity onPress={() => router.back()}>
              <Text className="text-2xl">✕</Text>
            </TouchableOpacity>
          </View>

          {/* Loading State */}
          {getSavedQuery.isLoading && (
            <View className="py-8 items-center justify-center">
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          )}

          {/* Results List */}
          {!getSavedQuery.isLoading && savedResults.length > 0 && (
            <View className="gap-2">
              <Text className="text-lg font-semibold text-foreground">
                {savedResults.length} saved
              </Text>
              <FlatList
                data={savedResults}
                renderItem={renderResultItem}
                keyExtractor={(item) => item.id.toString()}
                scrollEnabled={false}
              />
            </View>
          )}

          {/* Empty State */}
          {!getSavedQuery.isLoading && savedResults.length === 0 && (
            <View className="py-12 items-center justify-center gap-3">
              <Text className="text-4xl">📚</Text>
              <Text className="text-lg font-semibold text-foreground">No saved results</Text>
              <Text className="text-sm text-muted text-center">
                Save search results to view them here later
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
