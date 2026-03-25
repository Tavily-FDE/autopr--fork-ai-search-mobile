import { View, Text } from "react-native";
import { useColors } from "@/hooks/use-colors";

export function SearchSkeleton() {
  const colors = useColors();

  return (
    <View className="gap-4">
      {/* AI Answer Skeleton */}
      <View
        className="p-4 rounded-lg gap-3"
        style={{ backgroundColor: colors.surface }}
      >
        <View className="flex-row items-center gap-2">
          <View
            className="w-6 h-6 rounded"
            style={{ backgroundColor: colors.border }}
          />
          <View
            className="flex-1 h-4 rounded"
            style={{ backgroundColor: colors.border }}
          />
        </View>
        <View className="gap-2">
          <View
            className="w-full h-4 rounded"
            style={{ backgroundColor: colors.border }}
          />
          <View
            className="w-5/6 h-4 rounded"
            style={{ backgroundColor: colors.border }}
          />
        </View>
      </View>

      {/* Results Skeleton */}
      {[1, 2, 3].map((i) => (
        <View
          key={i}
          className="p-4 rounded-lg gap-2"
          style={{ backgroundColor: colors.surface }}
        >
          <View
            className="w-2/3 h-3 rounded"
            style={{ backgroundColor: colors.border }}
          />
          <View
            className="w-full h-4 rounded"
            style={{ backgroundColor: colors.border }}
          />
          <View
            className="w-4/5 h-3 rounded"
            style={{ backgroundColor: colors.border }}
          />
        </View>
      ))}
    </View>
  );
}
