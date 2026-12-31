import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { mockDataClient } from "../lib/mockDataClient";
import { useTheme } from "../theme/ThemeContext";
import { QSBottomSheet } from "./QSBottomSheet";

import { useAuth } from "../context/AuthContext";


interface QSMemberSheetProps {
    visible: boolean;
    onClose: () => void;
    onMembersSelected: (members: { name: string; email: string; id?: string }[]) => void;
    existingMembers?: string[]; // to avoid adding duplicates
}

export const QSMemberSheet: React.FC<QSMemberSheetProps> = ({
    visible,
    onClose,
    onMembersSelected,
    existingMembers = []
}) => {
    const { theme } = useTheme();
    const { user } = useAuth(); // Get current user
    const [searchText, setSearchText] = useState("");
    const [searchResults, setSearchResults] = useState<any[]>([]);
    const [suggestedUsers, setSuggestedUsers] = useState<any[]>([]);
    const [selectedUsers, setSelectedUsers] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    const loadMockUsers = useCallback(async () => {
        if (!user) return [];
        const { data: matchedUsers, error } = await mockDataClient
            .from('profiles')
            .select('id, username, email, avatar')
            .neq('id', user.id);

        if (error) throw error;
        return (matchedUsers || []).map(u => ({
            id: u.id,
            name: u.username,
            email: u.email,
            avatar: u.avatar
        }));
    }, [user]);

    useEffect(() => {
        if (!visible || !user) return;
        let active = true;
        loadMockUsers()
            .then(users => {
                if (active) setSuggestedUsers(users);
            })
            .catch(error => console.error("Error loading mock users:", error));

        return () => {
            active = false;
        };
    }, [visible, user, loadMockUsers]);

    const handleSearch = async (text: string) => {
        setSearchText(text);
        if (text.length > 0 && user) {
            setLoading(true);
            try {
                const { data: users, error } = await mockDataClient
                    .from('profiles')
                    .select('id, username, email')
                    .neq('id', user.id)
                    .or(`email.ilike.%${text}%,username.ilike.%${text}%`);

                if (error) throw error;

                setSearchResults((users || []).map(u => ({
                    id: u.id,
                    name: u.username,
                    email: u.email
                })));
            } catch (error) {
                console.log("Error searching users:", error);
            } finally {
                setLoading(false);
            }
        } else {
            setSearchResults([]);
        }
    };

    const toggleSelection = (user: any) => {
        const isSelected = selectedUsers.find(u => u.email === user.email);
        if (isSelected) {
            setSelectedUsers(selectedUsers.filter(u => u.email !== user.email));
        } else {
            setSelectedUsers([...selectedUsers, user]);
        }
    };

    const handleClose = () => {
        setSearchText("");
        setSearchResults([]);
        setSelectedUsers([]);
        onClose();
    };

    const handleDone = () => {
        if (selectedUsers.length > 0) {
            onMembersSelected(selectedUsers.map(u => ({
                name: u.name,
                email: u.email,
                id: u.id
            })));
        }
        handleClose();
    };

    const renderUserItem = (user: any, isSuggestion = false) => {
        const isAlreadyMember = existingMembers.includes(user.name); // Simple check by name for now
        const isSelected = selectedUsers.find(u => u.email === user.email);

        return (
            <TouchableOpacity
                key={user.id || user.email}
                style={[styles.userRow, { borderColor: theme.colors.border }]}
                onPress={() => !isAlreadyMember && toggleSelection(user)}
                disabled={isAlreadyMember}
            >
                <View style={[styles.avatar, { backgroundColor: theme.colors.primaryLight }]}>
                    <Text style={{ color: theme.colors.primary, fontWeight: '700' }}>
                        {user.name.charAt(0).toUpperCase()}
                    </Text>
                </View>
                <View style={{ flex: 1 }}>
                    <Text style={[styles.userName, { color: theme.colors.text }]}>{user.name}</Text>
                    <Text style={[styles.userPhone, { color: theme.colors.textSecondary }]}>{user.email}</Text>
                </View>
                {isAlreadyMember ? (
                    <MaterialCommunityIcons name="check-circle" size={24} color={theme.colors.success} />
                ) : isSelected ? (
                    <View style={[styles.addButton, { backgroundColor: theme.colors.primary }]}>
                        <MaterialCommunityIcons name="check" size={20} color="#FFF" />
                    </View>
                ) : (
                    <View style={[styles.addButton, { backgroundColor: theme.colors.surface }]}>
                        <MaterialCommunityIcons name="plus" size={20} color={theme.colors.primary} />
                    </View>
                )}
            </TouchableOpacity>
        );
    };

    return (
        <QSBottomSheet
            visible={visible}
            onClose={handleClose}
            title="Add Members"
            showSearch
            searchPlaceholder="Search by name or email"
            searchValue={searchText}
            onSearchChange={handleSearch}
            showDoneButton={selectedUsers.length > 0}
            onDone={handleDone}
        >
            <View style={{ paddingBottom: 24 }}>
                {searchText.length > 0 ? (
                    <>
                        <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>SEARCH RESULTS</Text>
                        {searchResults.length > 0 ? (
                            searchResults.map(user => renderUserItem(user))
                        ) : (
                            !loading && <Text style={{ padding: 16, color: theme.colors.textTertiary, textAlign: 'center' }}>No users found</Text>
                        )}
                    </>
                ) : (
                    <>
                        {suggestedUsers.length > 0 && (
                            <>
                                <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>SUGGESTED</Text>
                                {suggestedUsers.map(user => renderUserItem(user, true))}
                            </>
                        )}
                    </>
                )}
            </View>
        </QSBottomSheet>
    );
};

const styles = StyleSheet.create({
    sectionTitle: {
        fontSize: 12,
        fontWeight: '700',
        letterSpacing: 1,
        marginBottom: 12,
        marginTop: 8,
    },
    userRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        gap: 12,
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    userName: {
        fontSize: 16,
        fontWeight: '500',
    },
    userPhone: {
        fontSize: 12,
        marginTop: 2,
    },
    addButton: {
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    }
});
