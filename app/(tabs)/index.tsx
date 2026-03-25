import { ScrollView, Text, View, TextInput, TouchableOpacity, FlatList, ActivityIndicator } from "react-native";
import { useState, useEffect } from "react";
import { useRouter } from "expo-router";
import { Pressable } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { trpc } from "@/lib/trpc";
import { useColors } from "@/hooks/use-colors";

export default function HomeScreen() {
  const colors = useColors();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const suggestedSearches = [
    "What is artificial intelligence?",
    "How does machine learning work?",
    "Best programming languages 2026",
    "React Native best practices",
    "Web development trends",
  ];

  // Load recent searches from history
  useEffect(() => {
    loadRecentSearches();
  }, []);

  const loadRecentSearches = async () => {
    try {
      // In a real app with auth, fetch from backend
      // For now, use mock data
      setRecentSearches([
        "React Native development",
        "AI search engines",
        "Mobile app design",
      ]);
    } catch (error) {
      console.error("Failed to load recent searches:", error);
    }
  };

  const handleSearch = async (query: string) => {
    if (!query.trim()) return;

    setIsLoading(true);
    try {
      // Navigate to results screen with query
      router.push({
        pathname: "/search-results",
        params: { query: query.trim() },
      });
    } catch (error) {
      console.error("Search failed:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSuggestedSearch = (query: string) => {
    setSearchQuery(query);
    handleSearch(query);
  };

  const handleRecentSearch = (query: string) => {
    setSearchQuery(query);
    handleSearch(query);
  };

  return (
    <ScreenContainer className="bg-background">
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
        <View className="flex-1 px-4 py-6 gap-8">
          {/* Header */}
          <View className="gap-2">
            <Text className="text-4xl font-bold text-foreground">Search</Text>
            <Text className="text-base text-muted">
              Find answers with AI-powered search
            </Text>
          </View>

          {/* Search Bar */}
          <View className="gap-3">
            <View
              className="flex-row items-center gap-3 px-4 py-3 rounded-full border-2"
              style={{ borderColor: colors.border, backgroundColor: colors.surface }}
            >
              <Text className="text-xl text-muted">🔍</Text>
              <TextInput
                className="flex-1 text-foreground"
                placeholder="Search anything..."
                placeholderTextColor={colors.muted}
                value={searchQuery}
                onChangeText={setSearchQuery}
                onSubmitEditing={() => handleSearch(searchQuery)}
                returnKeyType="search"
                editable={!isLoading}
              />
              {isLoading && <ActivityIndicator size="small" color={colors.primary} />}
            </View>
          </View>

          {/* Recent Searches */}
          {recentSearches.length > 0 && (
            <View className="gap-3">
              <Text className="text-lg font-semibold text-foreground">Recent</Text>
              <View className="gap-2">
                {recentSearches.map((search, index) => (
                  <TouchableOpacity
                    key={index}
                    onPress={() => handleRecentSearch(search)}
                    className="flex-row items-center gap-3 p-3 rounded-lg"
                    style={{ backgroundColor: colors.surface }}
                  >
                    <Text className="text-base text-muted">⏱️</Text>
                    <Text className="flex-1 text-foreground">{search}</Text>
                    <Text className="text-muted">›</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Suggested Searches */}
          <View className="gap-3">
            <Text className="text-lg font-semibold text-foreground">Suggested</Text>
            <View className="gap-2">
              {suggestedSearches.map((search, index) => (
                <TouchableOpacity
                  key={index}
                  onPress={() => handleSuggestedSearch(search)}
                  className="flex-row items-center gap-3 p-3 rounded-lg"
                  style={{ backgroundColor: colors.surface }}
                >
                  <Text className="text-base text-primary">✨</Text>
                  <Text className="flex-1 text-foreground text-sm">{search}</Text>
                  <Text className="text-muted">›</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Features Section */}
          <View className="gap-3 pt-4">
            <Text className="text-lg font-semibold text-foreground">Features</Text>
            <View className="gap-2">
              <View className="flex-row gap-2">
                <TouchableOpacity
                  className="flex-1 p-4 rounded-lg gap-2"
                  style={{ backgroundColor: colors.surface }}
                >
                  <Text className="text-2xl">🤖</Text>
                  <Text className="text-sm font-semibold text-foreground">AI Answers</Text>
                  <Text className="text-xs text-muted">Get instant answers</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  className="flex-1 p-4 rounded-lg gap-2"
                  style={{ backgroundColor: colors.surface }}
                >
                  <Text className="text-2xl">🔗</Text>
                  <Text className="text-sm font-semibold text-foreground">Web Results</Text>
                  <Text className="text-xs text-muted">Browse sources</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity
                onPress={() => router.push("/saved-results")}
                className="p-4 rounded-lg gap-2 flex-row items-center"
                style={{ backgroundColor: colors.surface }}
              >
                <Text className="text-2xl">📚</Text>
                <View className="flex-1">
                  <Text className="text-sm font-semibold text-foreground">Saved Results</Text>
                  <Text className="text-xs text-muted">View bookmarks</Text>
                </View>
                <Text className="text-muted">›</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
