import {
  ScrollView,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Linking,
} from "react-native";
import { useState, useEffect } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/hooks/use-auth";
import { trpc } from "@/lib/trpc";
import type { AppRouter } from "@/server/routers";
import { SearchSkeleton } from "@/components/search-skeleton";

interface SearchResult {
  title: string;
  url: string;
  snippet?: string;
  source?: string;
  favicon?: string;
}

export default function SearchResultsScreen() {
  const colors = useColors();
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const { query } = useLocalSearchParams<{ query: string }>();
  const [searchQuery, setSearchQuery] = useState(query || "");
  const [aiAnswer, setAiAnswer] = useState<string>("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [displayedQuery, setDisplayedQuery] = useState<string>("");
  const [error, setError] = useState<string>("");

  const searchMutation = trpc.search.web.useMutation({
    onSuccess: (data) => {
      const answer = typeof data.aiAnswer === "string" ? data.aiAnswer : "Unable to generate answer";
      setAiAnswer(answer);
      setResults(data.results as SearchResult[]);
    },
    onError: (err) => {
      console.error("Search error:", err);
      setError("Failed to perform search. Please try again.");
    },
  });

  const saveResultMutation = trpc.results.save.useMutation({
    onSuccess: () => {
      console.log("Result saved successfully");
    },
  });

  useEffect(() => {
    if (query) {
      performSearch(query);
    }
  }, [query]);

  const performSearch = async (searchTerm: string) => {
    if (!searchTerm.trim()) return;

    setError("");
    setDisplayedQuery(searchTerm);
    searchMutation.mutate({
      query: searchTerm,
      limit: 10,
    });
  };

  const handleSearch = () => {
    if (searchQuery.trim()) {
      performSearch(searchQuery);
    }
  };

  const isLoading = searchMutation.isPending;

  const handleResultPress = (url: string) => {
    Linking.openURL(url).catch(() => {
      console.error("Failed to open URL:", url);
    });
  };

  const handleSaveResult = (item: SearchResult) => {
    if (!isAuthenticated) {
      router.push("/oauth/callback");
      return;
    }

    saveResultMutation.mutate({
      title: item.title,
      url: item.url,
      snippet: item.snippet,
      source: item.source,
      favicon: item.favicon,
    });
  };

  const renderResultItem = ({ item }: { item: SearchResult }) => (
    <View
      className="mb-4 p-4 rounded-lg border"
      style={{ borderColor: colors.border, backgroundColor: colors.surface }}
    >
      <View className="gap-2">
        <View className="flex-row items-start justify-between gap-2">
          <TouchableOpacity className="flex-1" onPress={() => handleResultPress(item.url)}>
            <Text className="text-sm text-muted">{item.source}</Text>
            <Text className="text-base font-semibold text-foreground" numberOfLines={2}>
              {item.title}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => handleSaveResult(item)} className="p-2">
            <Text className="text-lg">📚</Text>
          </TouchableOpacity>
        </View>
        <Text className="text-sm text-muted" numberOfLines={3}>
          {item.snippet}
        </Text>
      </View>
    </View>
  );

  return (
    <ScreenContainer className="bg-background">
      <ScrollView showsVerticalScrollIndicator={false}>
        <View className="px-4 py-4 gap-4">
          {/* Search Bar */}
          <View
            className="flex-row items-center gap-3 px-4 py-3 rounded-full border-2"
            style={{ borderColor: colors.border, backgroundColor: colors.surface }}
          >
            <TouchableOpacity onPress={() => router.back()}>
              <Text className="text-xl">‹</Text>
            </TouchableOpacity>
            <TextInput
              className="flex-1 text-foreground"
              placeholder="Search..."
              placeholderTextColor={colors.muted}
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={handleSearch}
              returnKeyType="search"
              editable={!isLoading}
            />
            {isLoading && <ActivityIndicator size="small" color={colors.primary} />}
            {!isLoading && (
              <TouchableOpacity onPress={handleSearch}>
                <Text className="text-xl text-primary">🔍</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Error State */}
          {error && (
            <View className="p-4 rounded-lg bg-error/10 border border-error">
              <Text className="text-error text-sm">{error}</Text>
              <TouchableOpacity
                onPress={() => performSearch(searchQuery)}
                className="mt-2 p-2 rounded bg-error"
              >
                <Text className="text-white text-center font-semibold">Retry</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Loading State */}
          {isLoading && (
            <View className="gap-4">
              <SearchSkeleton />
            </View>
          )}

          {/* AI Answer Card */}
          {aiAnswer && (
            <View
              className="p-4 rounded-lg border-2 gap-3"
              style={{ borderColor: colors.primary, backgroundColor: colors.surface }}
            >
              <View className="flex-row items-center gap-2">
                <Text className="text-xl">🤖</Text>
                <Text className="text-sm font-semibold text-primary">AI Answer</Text>
              </View>
              <Text className="text-base text-foreground leading-relaxed">{aiAnswer}</Text>
            </View>
          )}

          {/* Results List */}
          {results.length > 0 && (
            <View className="gap-2">
              <Text className="text-lg font-semibold text-foreground">
                Results ({results.length})
              </Text>
              <FlatList
                data={results}
                renderItem={renderResultItem}
                keyExtractor={(item, index) => `${item.url}-${index}`}
                scrollEnabled={false}
              />
            </View>
          )}

          {/* Empty State */}
          {!isLoading && results.length === 0 && !error && aiAnswer === "" && (
            <View className="py-8 items-center justify-center gap-3">
              <Text className="text-4xl">🔍</Text>
              <Text className="text-lg font-semibold text-foreground">No results found</Text>
              <Text className="text-sm text-muted text-center">Try a different search term</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
