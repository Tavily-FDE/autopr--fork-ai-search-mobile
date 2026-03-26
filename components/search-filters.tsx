import { View, Text, TouchableOpacity, ScrollView, Modal } from "react-native";
import { useState } from "react";
import { useColors } from "@/hooks/use-colors";

export interface SearchFilters {
  dateRange: "any" | "day" | "week" | "month" | "year";
  contentType: "all" | "news" | "images" | "videos" | "documents";
  language: "en" | "es" | "fr" | "de" | "zh" | "ja" | "ko" | "pt" | "ru" | "ar";
}

interface SearchFiltersProps {
  filters: SearchFilters;
  onFiltersChange: (filters: SearchFilters) => void;
  isVisible: boolean;
  onClose: () => void;
}

const DATE_RANGES = [
  { label: "Any time", value: "any" as const },
  { label: "Past day", value: "day" as const },
  { label: "Past week", value: "week" as const },
  { label: "Past month", value: "month" as const },
  { label: "Past year", value: "year" as const },
];

const CONTENT_TYPES = [
  { label: "All", value: "all" as const },
  { label: "News", value: "news" as const },
  { label: "Images", value: "images" as const },
  { label: "Videos", value: "videos" as const },
  { label: "Documents", value: "documents" as const },
];

const LANGUAGES = [
  { label: "English", value: "en" as const },
  { label: "Spanish", value: "es" as const },
  { label: "French", value: "fr" as const },
  { label: "German", value: "de" as const },
  { label: "Chinese", value: "zh" as const },
  { label: "Japanese", value: "ja" as const },
  { label: "Korean", value: "ko" as const },
  { label: "Portuguese", value: "pt" as const },
  { label: "Russian", value: "ru" as const },
  { label: "Arabic", value: "ar" as const },
];

export function SearchFiltersModal({
  filters,
  onFiltersChange,
  isVisible,
  onClose,
}: SearchFiltersProps) {
  const colors = useColors();
  const [tempFilters, setTempFilters] = useState(filters);

  const handleApplyFilters = () => {
    onFiltersChange(tempFilters);
    onClose();
  };

  const handleResetFilters = () => {
    const defaultFilters: SearchFilters = {
      dateRange: "any",
      contentType: "all",
      language: "en",
    };
    setTempFilters(defaultFilters);
    onFiltersChange(defaultFilters);
    onClose();
  };

  return (
    <Modal
      visible={isVisible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
        <View
          className="flex-1 rounded-t-3xl p-6 gap-4"
          style={{ backgroundColor: colors.background, marginTop: "auto" }}
        >
          {/* Header */}
          <View className="flex-row items-center justify-between mb-2">
            <Text className="text-2xl font-bold text-foreground">Filters</Text>
            <TouchableOpacity onPress={onClose}>
              <Text className="text-2xl text-muted">✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
            {/* Date Range Filter */}
            <View className="gap-3 mb-6">
              <Text className="text-lg font-semibold text-foreground">Date Range</Text>
              <View className="gap-2">
                {DATE_RANGES.map((item, idx) => (
                  <TouchableOpacity
                    key={`date-${idx}`}
                    onPress={() =>
                      setTempFilters((prev) => ({ ...prev, dateRange: item.value }))
                    }
                    className="flex-row items-center p-3 rounded-lg"
                    style={{
                      backgroundColor:
                        tempFilters.dateRange === item.value
                          ? colors.primary
                          : colors.surface,
                    }}
                  >
                    <View
                      className="w-5 h-5 rounded-full border-2 mr-3"
                      style={{
                        borderColor:
                          tempFilters.dateRange === item.value
                            ? colors.background
                            : colors.border,
                        backgroundColor:
                          tempFilters.dateRange === item.value
                            ? colors.background
                            : "transparent",
                      }}
                    >
                      {tempFilters.dateRange === item.value && (
                        <View className="flex-1 items-center justify-center">
                          <Text className="text-xs font-bold text-primary">✓</Text>
                        </View>
                      )}
                    </View>
                    <Text
                      className="text-base font-medium"
                      style={{
                        color:
                          tempFilters.dateRange === item.value
                            ? colors.background
                            : colors.foreground,
                      }}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Content Type Filter */}
            <View className="gap-3 mb-6">
              <Text className="text-lg font-semibold text-foreground">Content Type</Text>
              <View className="flex-row flex-wrap gap-2">
                {CONTENT_TYPES.map((item) => (
                  <TouchableOpacity
                    key={item.value}
                    onPress={() =>
                      setTempFilters((prev) => ({ ...prev, contentType: item.value }))
                    }
                    className="px-4 py-2 rounded-full border-2"
                    style={{
                      borderColor:
                        tempFilters.contentType === item.value
                          ? colors.primary
                          : colors.border,
                      backgroundColor:
                        tempFilters.contentType === item.value
                          ? colors.primary
                          : colors.surface,
                    }}
                  >
                    <Text
                      className="text-sm font-medium"
                      style={{
                        color:
                          tempFilters.contentType === item.value
                            ? colors.background
                            : colors.foreground,
                      }}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Language Filter */}
            <View className="gap-3 mb-6">
              <Text className="text-lg font-semibold text-foreground">Language</Text>
              <View className="gap-2">
                {LANGUAGES.map((item, idx) => (
                  <TouchableOpacity
                    key={`lang-${idx}`}
                    onPress={() =>
                      setTempFilters((prev) => ({ ...prev, language: item.value }))
                    }
                    className="flex-row items-center p-3 rounded-lg"
                    style={{
                      backgroundColor:
                        tempFilters.language === item.value
                          ? colors.primary
                          : colors.surface,
                    }}
                  >
                    <View
                      className="w-5 h-5 rounded-full border-2 mr-3"
                      style={{
                        borderColor:
                          tempFilters.language === item.value
                            ? colors.background
                            : colors.border,
                        backgroundColor:
                          tempFilters.language === item.value
                            ? colors.background
                            : "transparent",
                      }}
                    >
                      {tempFilters.language === item.value && (
                        <View className="flex-1 items-center justify-center">
                          <Text className="text-xs font-bold text-primary">✓</Text>
                        </View>
                      )}
                    </View>
                    <Text
                      className="text-base font-medium"
                      style={{
                        color:
                          tempFilters.language === item.value
                            ? colors.background
                            : colors.foreground,
                      }}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </ScrollView>

          {/* Action Buttons */}
          <View className="gap-3 mt-4">
            <TouchableOpacity
              onPress={handleApplyFilters}
              className="p-4 rounded-full"
              style={{ backgroundColor: colors.primary }}
            >
              <Text className="text-center text-white font-semibold text-base">
                Apply Filters
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleResetFilters}
              className="p-4 rounded-full border-2"
              style={{ borderColor: colors.border }}
            >
              <Text className="text-center text-foreground font-semibold text-base">
                Reset All
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function SearchFiltersBadge({ filters }: { filters: SearchFilters }) {
  const colors = useColors();
  const activeFilters = [
    filters.dateRange !== "any" && `${filters.dateRange}`,
    filters.contentType !== "all" && filters.contentType,
    filters.language !== "en" && filters.language,
  ].filter(Boolean);

  if (activeFilters.length === 0) return null;

  return (
    <View className="flex-row gap-2 flex-wrap">
      {activeFilters.map((filter, idx) => (
        <View
          key={`filter-${idx}`}
          className="px-3 py-1 rounded-full"
          style={{ backgroundColor: colors.primary }}
        >
          <Text className="text-xs font-semibold text-white capitalize">{filter}</Text>
        </View>
      ))}
    </View>
  );
}
