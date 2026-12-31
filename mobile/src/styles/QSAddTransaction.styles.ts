import { StyleSheet } from "react-native";
import { Theme } from "../theme/theme";

export const createStyles = (theme: Theme) => StyleSheet.create({
    modalBackdrop: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    sheetContainer: {
        height: '92%',
        overflow: 'hidden',
        backgroundColor: theme.isDark ? 'rgba(12, 20, 36, 0.88)' : 'rgba(248, 250, 255, 0.88)',
        borderTopLeftRadius: 26,
        borderTopRightRadius: 26,
        borderWidth: 1,
        borderBottomWidth: 0,
        borderColor: theme.isDark ? 'rgba(255,255,255,0.17)' : 'rgba(255,255,255,0.86)',
        shadowColor: theme.isDark ? '#000000' : '#334155',
        shadowOffset: { width: 0, height: -8 },
        shadowOpacity: theme.isDark ? 0.32 : 0.16,
        shadowRadius: 24,
        elevation: 20,
    },
    scrollContent: {
        paddingHorizontal: theme.spacing.m,
        paddingTop: theme.spacing.s,
        paddingBottom: 104,
    },

    // Type Segmented Control
    typeContainer: {
        flexDirection: 'row',
        backgroundColor: theme.colors.backgroundSecondary,
        borderRadius: theme.borderRadius.l,
        padding: 4,
        marginBottom: theme.spacing.s,
        borderWidth: 1,
        borderColor: theme.colors.border,
    },
    typeButton: {
        flex: 1,
        paddingVertical: 8,
        alignItems: 'center',
        borderRadius: theme.borderRadius.l,
    },
    activeTypeButton: {
        backgroundColor: theme.colors.primary,
        ...theme.shadows.small,
    },
    typeText: {
        fontSize: 13,
        fontWeight: '600',
        color: theme.colors.textSecondary,
    },
    activeTypeText: {
        color: '#FFFFFF',
        fontWeight: '700',
    },

    // Amount Section
    amountSection: {
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: theme.spacing.m,
        paddingTop: 4,
        paddingBottom: 6,
    },
    amountLabel: {
        ...theme.typography.bodySmall,
        color: theme.colors.textSecondary,
        marginBottom: 4,
        fontSize: 10,
        fontWeight: '700',
        letterSpacing: 1,
        textTransform: 'uppercase',
    },
    amountInputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    currencySymbol: {
        fontSize: 25,
        fontWeight: '700',
        color: theme.colors.textTertiary,
        marginRight: 4,
    },
    amountInput: {
        fontSize: 46,
        fontWeight: '700',
        color: theme.colors.text,
        textAlign: 'center',
        minWidth: 100,
        padding: 0,
    },

    // Input Group
    inputGroup: {
        marginBottom: theme.spacing.s + 2,
    },
    label: {
        fontSize: 10,
        fontWeight: '700',
        color: theme.colors.textSecondary,
        marginBottom: 5,
        marginLeft: 2,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.s,
        backgroundColor: theme.colors.card,
        borderRadius: theme.borderRadius.l,
        paddingHorizontal: 11,
        paddingVertical: 9,
        borderWidth: 1,
        borderColor: theme.colors.border,
        ...theme.shadows.small,
    },
    inputWrapperFocused: {
        borderColor: theme.colors.primary,
    },
    iconContainer: {
        width: 32,
        height: 32,
        borderRadius: 11,
        backgroundColor: theme.colors.backgroundSecondary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    input: {
        flex: 1,
        fontSize: 14,
        fontWeight: '500',
        color: theme.colors.text,
        padding: 0,
        textAlign: 'left',
        textAlignVertical: 'top',
    },
    multilineInput: {
        minHeight: 76,
        paddingTop: 9,
    },
    toolbar: {
        flexDirection: 'row',
        gap: theme.spacing.s,
        marginBottom: theme.spacing.s,
        paddingHorizontal: 4,
    },
    toolbarButton: {
        paddingHorizontal: 9,
        paddingVertical: 5,
        backgroundColor: theme.colors.backgroundSecondary,
        borderRadius: theme.borderRadius.s,
        borderWidth: 1,
        borderColor: theme.colors.border,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    toolbarButtonText: {
        fontSize: 12,
        fontWeight: '600',
        color: theme.colors.textSecondary,
    },
    selectButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    selectText: {
        fontSize: 14,
        fontWeight: '600',
        color: theme.colors.text,
    },
    selectPlaceholder: {
        fontSize: 14,
        fontWeight: '500',
        color: theme.colors.textTertiary,
    },

    // Recurring Section
    recurringToggleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    recurringContainer: {
        backgroundColor: theme.colors.backgroundSecondary,
        borderRadius: theme.borderRadius.xl,
        padding: 4,
        flexDirection: 'row',
        borderWidth: 1,
        borderColor: theme.colors.border,
    },
    recurringButton: {
        flex: 1,
        paddingVertical: 12,
        alignItems: 'center',
        borderRadius: theme.borderRadius.l,
    },
    activeRecurringButton: {
        backgroundColor: theme.colors.primary,
        ...theme.shadows.small,
    },
    inactiveRecurringButton: {
        backgroundColor: 'transparent',
    },
    recurringText: {
        fontSize: 14,
        fontWeight: '600',
        color: theme.colors.textSecondary,
    },
    activeRecurringText: {
        color: '#FFFFFF',
        fontWeight: '700',
    },

    // Optional link selector grid
    linkPillsSection: {
        marginBottom: theme.spacing.m,
    },
    linksHeadingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 8,
        paddingHorizontal: 2,
    },
    linkPillsLabel: {
        fontSize: 12,
        fontWeight: '700',
        color: theme.colors.text,
    },
    linkOptionalLabel: {
        fontSize: 9,
        fontWeight: '700',
        color: theme.colors.textTertiary,
        letterSpacing: 0.7,
    },
    linkTilesGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        rowGap: 8,
    },
    linkTile: {
        width: '48.5%',
        minHeight: 42,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 7,
        paddingVertical: 5,
        borderRadius: 12,
        borderWidth: 1,
        backgroundColor: theme.colors.card,
        gap: 5,
    },
    linkTileActive: {
        backgroundColor: theme.colors.surface,
    },
    linkTileWide: {
        width: '100%',
    },
    linkTileMain: {
        flex: 1,
        minWidth: 0,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 7,
    },
    linkTileIcon: {
        width: 26,
        height: 26,
        borderRadius: 9,
        alignItems: 'center',
        justifyContent: 'center',
    },
    linkTileTitle: {
        color: theme.colors.text,
        fontSize: 10,
        fontWeight: '700',
        flex: 1,
        minWidth: 0,
    },
    // Save Button
    saveButtonContainer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        paddingHorizontal: theme.spacing.m,
        paddingTop: theme.spacing.s,
        paddingBottom: theme.spacing.m,
        backgroundColor: theme.isDark ? 'rgba(12, 20, 36, 0.94)' : 'rgba(248, 250, 255, 0.94)',
        borderTopWidth: 1,
        borderTopColor: theme.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(148,163,184,0.22)',
    },
    saveButton: {
    },
});
