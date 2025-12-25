import React from 'react';
import { View, Text, TouchableOpacity, TextInput, Switch as RNSwitch, Modal as RNModal, StyleSheet, type ViewStyle, type TextStyle, ScrollView } from 'react-native';

const THEME = {
    colors: {
        primary: '#18181b', // zinc-900
        primaryText: '#ffffff',
        secondary: '#ffffff',
        secondaryText: '#18181b',
        danger: '#e11d48', // rose-600
        dangerText: '#ffffff',
        ghost: 'transparent',
        ghostText: '#3f3f46', // zinc-700
        border: '#e4e4e7', // zinc-200
        background: '#f4f4f5', // zinc-100
        card: '#ffffff',
    },
    darkColors: {
        // Simple dark mode stub if needed later
    }
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: THEME.colors.card,
        borderRadius: 16,
        padding: 16,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 2,
        borderWidth: 1,
        borderColor: 'rgba(228, 228, 231, 0.5)', // zinc-200 / 0.5
    },
    buttonBase: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 12,
        paddingHorizontal: 16,
        height: 44, // Mobile touch target
    },
    buttonSm: {
        height: 36,
        paddingHorizontal: 12,
    },
    textInput: {
        height: 48,
        borderWidth: 1,
        borderColor: THEME.colors.border,
        borderRadius: 12,
        paddingHorizontal: 16,
        backgroundColor: '#fff',
        fontSize: 16,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#18181b',
        marginBottom: 8,
    },
    hint: {
        fontSize: 12,
        color: '#71717a', // zinc-500
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: 'white',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
        maxHeight: '90%',
    },
});

export function Card({ children, style }: { children: React.ReactNode, style?: ViewStyle }) {
    return <View style={[styles.card, style]}>{children}</View>;
}

export function Button({
    children,
    onPress,
    variant = 'secondary',
    size = 'md',
    disabled,
    style
}: any) {
    const isPrimary = variant === 'primary';
    const isDanger = variant === 'danger';
    const isGhost = variant === 'ghost';

    let bg = THEME.colors.secondary;
    let fg = THEME.colors.secondaryText;
    let border = 1;

    if (isPrimary) { bg = THEME.colors.primary; fg = THEME.colors.primaryText; border = 0; }
    if (isDanger) { bg = THEME.colors.danger; fg = THEME.colors.dangerText; border = 0; }
    if (isGhost) { bg = 'transparent'; fg = THEME.colors.ghostText; border = 0; }

    if (disabled) {
        bg = '#e4e4e7'; // zinc-200
        fg = '#a1a1aa'; // zinc-400
    }

    return (
        <TouchableOpacity
            onPress={onPress}
            disabled={disabled}
            activeOpacity={0.7}
            style={[
                styles.buttonBase,
                size === 'sm' && styles.buttonSm,
                { backgroundColor: bg, borderColor: THEME.colors.border, borderWidth: border },
                style
            ]}
        >
            <Text style={{ color: fg, fontWeight: '600', fontSize: size === 'sm' ? 14 : 16 }}>{children}</Text>
        </TouchableOpacity>
    );
}

export function Badge({ children, tone = 'neutral' }: { children: React.ReactNode, tone?: 'neutral' | 'good' | 'active' }) {
    let bg = '#f4f4f5'; // zinc-100
    let fg = '#3f3f46'; // zinc-700
    let border = '#e4e4e7';

    if (tone === 'good') {
        bg = '#ecfdf5'; // emerald-50
        fg = '#065f46'; // emerald-800
        border = '#a7f3d0';
    } else if (tone === 'active') {
        bg = '#f0f9ff'; // sky-50
        fg = '#075985'; // sky-800
        border = '#bae6fd';
    }

    return (
        <View style={{
            backgroundColor: bg,
            borderColor: border,
            borderWidth: 1,
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: 999,
            alignSelf: 'flex-start',
        }}>
            <Text style={{ color: fg, fontSize: 12, fontWeight: '600' }}>{children}</Text>
        </View>
    );
}

export function Input(props: any) {
    return <TextInput {...props} style={[styles.textInput, props.style]} placeholderTextColor="#a1a1aa" />;
}

export function Field({ label, hint, children }: any) {
    return (
        <View style={{ marginBottom: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <Text style={styles.label}>{label}</Text>
                {hint && <Text style={styles.hint}>{hint}</Text>}
            </View>
            {children}
        </View>
    );
}

export function Switch({ checked, onChange, label, description }: any) {
    return (
        <TouchableOpacity
            onPress={() => onChange(!checked)}
            style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingVertical: 12,
                borderWidth: 1,
                borderColor: '#e4e4e7',
                borderRadius: 12,
                paddingHorizontal: 12,
                backgroundColor: 'white'
            }}
        >
            <View style={{ flex: 1, marginRight: 16 }}>
                <Text style={{ fontSize: 16, fontWeight: '500', color: '#18181b' }}>{label}</Text>
                {description && <Text style={{ fontSize: 12, color: '#71717a', marginTop: 2 }}>{description}</Text>}
            </View>
            <RNSwitch value={checked} onValueChange={onChange} trackColor={{ true: '#18181b' }} />
        </TouchableOpacity>
    );
}

export function Modal({ open, title, children, onClose, footer }: any) {
    if (!open) return null;
    return (
        <RNModal transparent visible={open} animationType="slide" onRequestClose={onClose}>
            <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16, alignItems: 'center' }}>
                        <Text style={{ fontSize: 18, fontWeight: '700' }}>{title}</Text>
                        <TouchableOpacity onPress={onClose} style={{ padding: 4 }}>
                            <Text style={{ color: '#71717a', fontWeight: '600' }}>Close</Text>
                        </TouchableOpacity>
                    </View>
                    <ScrollView style={{ marginBottom: 16 }}>
                        {children}
                    </ScrollView>
                    {footer && <View style={{ borderTopWidth: 1, borderTopColor: '#e4e4e7', paddingTop: 16 }}>{footer}</View>}
                </View>
            </View>
        </RNModal>
    );
}
