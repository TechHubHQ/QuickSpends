import { MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import { Pressable, Text, View } from "react-native";
import { useTheme } from "../theme/ThemeContext";

interface QSMonthSelectorProps {
  month: Date;
  onPrev: () => void;
  onNext: () => void;
}

export const QSMonthSelector: React.FC<QSMonthSelectorProps> = ({
  month,
  onPrev,
  onNext,
}) => {
  const { theme } = useTheme();

  const monthName = month.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const isCurrentMonth = (() => {
    const now = new Date();
    return (
      month.getMonth() === now.getMonth() &&
      month.getFullYear() === now.getFullYear()
    );
  })();

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        padding: 7,
        paddingHorizontal: theme.spacing.m,
        marginHorizontal: theme.spacing.m,
        marginBottom: theme.spacing.s,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: theme.colors.border,
        backgroundColor: theme.colors.surface,
      }}
    >
      <Pressable
        onPress={onPrev}
        style={({ pressed }) => ({
          opacity: pressed ? 0.6 : 1,
          width: 38,
          height: 38,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: theme.colors.backgroundSecondary,
          borderRadius: 13,
        })}
      >
        <MaterialCommunityIcons
          name="chevron-left"
          size={24}
          color={theme.colors.text}
        />
      </Pressable>

      <View style={{
        flexDirection: "row",
        alignItems: "center",
        gap: theme.spacing.s,
        flex: 1,
        justifyContent: "center",
        paddingHorizontal: theme.spacing.s,
      }}>
        <Text
          style={{
            fontSize: theme.typography.h3.fontSize,
            fontWeight: "700",
            color: theme.colors.text,
            textAlign: "center",
          }}
        >
          {monthName}
        </Text>

        {isCurrentMonth && (
          <View
            style={{
              backgroundColor: theme.colors.primary,
              borderRadius: 20,
              paddingHorizontal: 10,
              paddingVertical: 3,
            }}
          >
            <Text
              style={{
                fontSize: 10,
                color: theme.colors.onPrimary,
                fontWeight: "700",
                textTransform: "uppercase",
                letterSpacing: 0.5,
              }}
            >
              Now
            </Text>
          </View>
        )}
      </View>

      <Pressable
        onPress={onNext}
        style={({ pressed }) => ({
          opacity: pressed ? 0.6 : 1,
          width: 38,
          height: 38,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: theme.colors.backgroundSecondary,
          borderRadius: theme.borderRadius.m,
        })}
      >
        <MaterialCommunityIcons
          name="chevron-right"
          size={24}
          color={theme.colors.text}
        />
      </Pressable>
    </View>
  );
};
