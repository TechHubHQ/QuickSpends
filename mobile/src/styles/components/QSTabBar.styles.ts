import { Dimensions, Platform, StyleSheet } from "react-native";

const { width } = Dimensions.get("window");
const TAB_BAR_HEIGHT = 70;
const FAB_SIZE = 42;

export const createStyles = (colors: any, isDark: boolean) => StyleSheet.create({
    container: {
        position: "absolute",
        left: 16,
        width: width - 32,
        backgroundColor: isDark ? "rgba(15,29,51,0.96)" : "rgba(255,255,255,0.97)",
        borderWidth: 1,
        borderColor: isDark ? "#38578A" : "#CBD5E1",
        borderRadius: 24,
        zIndex: 20,
        elevation: 12,
        ...Platform.select({
            web: { boxShadow: "0px 8px 24px rgba(2, 8, 23, 0.28)" },
            default: {
                shadowColor: "#020817",
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: isDark ? 0.32 : 0.14,
                shadowRadius: 18,
            },
        }),
    },
    tabsContainer: {
        flexDirection: "row",
        height: TAB_BAR_HEIGHT,
        alignItems: "center",
        justifyContent: "space-evenly",
        paddingHorizontal: 8,
    },
    tabItem: {
        alignItems: "center",
        justifyContent: "center",
        flex: 1,
        minHeight: TAB_BAR_HEIGHT,
    },
    tabLabel: {
        fontSize: 10,
        fontWeight: "600",
        marginTop: 4,
    },
    fab: {
        flex: 1,
        width: FAB_SIZE,
        height: FAB_SIZE,
        borderRadius: FAB_SIZE / 2,
        alignItems: "center",
        justifyContent: "center",
        marginHorizontal: 6,
        elevation: 3,
        ...Platform.select({
            web: {
                boxShadow: "0px 2px 5px rgba(19, 127, 236, 0.24)",
            },
            default: {
                shadowColor: "#137fec",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.22,
                shadowRadius: 5,
            }
        }),
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.4)",
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: TAB_BAR_HEIGHT + 20,
    },
    menuContainer: {
        width: width - 48,
        borderRadius: 24,
        padding: 24,
        gap: 16,
        elevation: 10,
        ...Platform.select({
            web: {
                boxShadow: "0px 4px 12px rgba(0, 0, 0, 0.1)",
            },
            default: {
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.1,
                shadowRadius: 12,
            }
        }),
    },
    menuOption: {
        flexDirection: "row",
        alignItems: "center",
        gap: 16,
    },
    optionIcon: {
        width: 44,
        height: 44,
        borderRadius: 12,
        alignItems: "center",
        justifyContent: "center",
    },
    optionLabel: {
        fontSize: 16,
        fontWeight: "600",
    },
});
