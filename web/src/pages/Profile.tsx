import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
    UserCircle, LogOut, Radio, Plus, Edit2,
    Calendar, ShieldCheck, Zap, Award, History
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { channelService } from '../services/channelService';
import { updateProfile } from 'firebase/auth';
import type { Channel } from '../types';
import { PageTransition, StaggerContainer, StaggerItem } from '../components/PageTransitions';

const Profile: React.FC = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [userChannels, setUserChannels] = useState<Channel[]>([]);
    const [isEditingProfile, setIsEditingProfile] = useState(false);
    const [profileName, setProfileName] = useState('');
    const [profilePhoto, setProfilePhoto] = useState('');

    useEffect(() => {
        if (user) {
            channelService.getUserChannels(user.uid).then(setUserChannels);
            setProfileName(user.displayName || '');
            setProfilePhoto(user.photoURL || '');
        }
    }, [user]);

    if (!user) return null;

    const stats = [
        { label: 'Channels', value: userChannels.length, icon: Radio, color: 'text-blue-500' },
        { label: 'Deals Posted', value: 12, icon: Zap, color: 'text-yellow-500' },
        { label: 'Reputation', value: 'Elite', icon: Award, color: 'text-purple-500' },
    ];

    return (
        <PageTransition>
            <div className="max-w-7xl mx-auto py-12 px-4 space-y-12">
                <header className="space-y-2">
                    <h1 className="font-display text-display-lg text-gray-900 leading-none">Command Center</h1>
                    <p className="font-sans text-body-lg text-gray-400">Manage your deals, channels, and profile from one hub.</p>
                </header>

                <StaggerContainer className="grid grid-cols-1 md:grid-cols-4 grid-rows-2 gap-6 h-auto md:h-[600px]">
                    {/* User Profile Card (Large Bento) */}
                    <StaggerItem className="md:col-span-2 md:row-span-2 glass-strong rounded-[3rem] p-8 relative overflow-hidden flex flex-col justify-between border-white/50 shadow-2xl">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 blur-[100px] -mr-32 -mt-32" />

                        <div className="relative space-y-8">
                            <div className="flex items-start justify-between">
                                <div className="relative">
                                    <div className="w-32 h-32 rounded-[2.5rem] bg-white p-1 shadow-2xl border-2 border-primary/20 overflow-hidden">
                                        <img src={user.photoURL || 'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix'} className="w-full h-full object-cover" alt="" />
                                    </div>
                                    <button className="absolute -bottom-2 -right-2 w-10 h-10 rounded-2xl bg-gray-900 text-white flex items-center justify-center hover:bg-primary transition-all">
                                        <Edit2 className="w-4 h-4" />
                                    </button>
                                </div>
                                <div className="text-right">
                                    <div className="bg-green-100 text-green-700 px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest inline-flex items-center gap-2">
                                        <ShieldCheck className="w-3 h-3" /> VERIFIED AGENT
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <h2 className="font-display text-display-xl text-gray-900 leading-none">{user.displayName || 'Anonymous Hunter'}</h2>
                                <p className="font-sans text-body-lg text-gray-400">{user.email}</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-4 pt-8 border-t border-gray-100">
                            {stats.map((s, i) => (
                                <div key={i} className="space-y-1">
                                    <div className="flex items-center gap-2">
                                        <s.icon className={`w-4 h-4 ${s.color}`} />
                                        <span className="font-sans text-caption text-gray-400 font-bold uppercase tracking-tighter">{s.label}</span>
                                    </div>
                                    <p className="font-accent text-heading text-gray-900">{s.value}</p>
                                </div>
                            ))}
                        </div>
                    </StaggerItem>

                    {/* Channels Bento */}
                    <StaggerItem className="md:col-span-2 glass-strong rounded-[3rem] p-8 border-white/50 shadow-xl flex flex-col justify-between group overflow-hidden">
                        <div className="flex items-center justify-between">
                            <h3 className="font-display text-heading-xl text-gray-900">Broadcast Channels</h3>
                            <Link to="/channels" className="h-12 w-12 rounded-2xl bg-gray-900 text-white flex items-center justify-center hover:bg-primary transition-all group-hover:scale-110 active:scale-90">
                                <Plus className="w-6 h-6" />
                            </Link>
                        </div>

                        <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar">
                            {userChannels.length > 0 ? userChannels.map(c => (
                                <div key={c.id} className="min-w-[120px] text-center space-y-2 group/ch cursor-pointer">
                                    <div className="w-20 h-20 mx-auto rounded-3xl bg-white shadow-lg border border-gray-100 p-1 group-hover/ch:border-primary transition-colors">
                                        <img src={c.avatar_url || `https://api.dicebear.com/7.x/identicon/svg?seed=${c.name}`} className="w-full h-full object-cover rounded-2xl" alt="" />
                                    </div>
                                    <p className="font-sans text-caption font-black text-gray-900 truncate px-2">{c.name}</p>
                                </div>
                            )) : (
                                <p className="text-gray-400 font-sans italic">No channels found. Start broadcasting today.</p>
                            )}
                        </div>
                    </StaggerItem>

                    {/* Actions Bento */}
                    <StaggerItem className="md:col-span-1 glass-strong rounded-[3rem] p-8 border-white/50 shadow-xl flex flex-col items-center justify-center space-y-4 group hover:bg-rose-50/50 transition-colors">
                        <div className="w-16 h-16 rounded-[1.5rem] bg-rose-100 text-rose-500 flex items-center justify-center group-hover:scale-110 transition-transform">
                            <LogOut className="w-8 h-8" />
                        </div>
                        <button onClick={() => logout()} className="font-display text-heading text-gray-900 hover:text-rose-600 transition-colors">DISCONNECT</button>
                    </StaggerItem>

                    {/* Meta Bento */}
                    <StaggerItem className="md:col-span-1 glass-strong rounded-[3rem] p-8 border-white/50 shadow-xl flex flex-col justify-between">
                        <Calendar className="w-8 h-8 text-primary" />
                        <div>
                            <p className="font-sans text-caption text-gray-400 font-black tracking-widest uppercase">Member Since</p>
                            <p className="font-accent text-heading text-gray-900">FEB 2024</p>
                        </div>
                    </StaggerItem>
                </StaggerContainer>

                <div className="space-y-8 pt-12">
                    <div className="flex items-center gap-4">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                            <History className="w-5 h-5 text-primary" />
                        </div>
                        <h2 className="font-display text-display-lg text-gray-900">MISSION HISTORY</h2>
                    </div>

                    <div className="space-y-6 relative before:absolute before:left-8 before:top-2 before:bottom-0 before:w-px before:bg-gradient-to-b before:from-primary/50 before:to-transparent">
                        {[1, 2, 3].map(i => (
                            <motion.div
                                key={i}
                                initial={{ opacity: 0, x: -20 }}
                                whileInView={{ opacity: 1, x: 0 }}
                                className="relative pl-20 group"
                            >
                                <div className="absolute left-[30px] top-6 w-4 h-4 rounded-full bg-white border-2 border-primary shadow-[0_0_10px_rgba(79,70,229,0.5)] z-10 group-hover:scale-150 transition-transform" />
                                <div className="glass-strong p-6 rounded-[2rem] border-white/50 shadow-xl hover:shadow-2xl transition-all max-w-2xl">
                                    <div className="flex items-center gap-6">
                                        <div className="w-24 h-24 rounded-2xl bg-white p-2 shadow-inner flex-shrink-0">
                                            <img src={`https://placehold.co/100?text=Deal+${i}`} className="w-full h-full object-contain" alt="" />
                                        </div>
                                        <div className="flex-1 space-y-2">
                                            <div className="flex items-center justify-between">
                                                <span className="font-sans text-[10px] font-black text-primary uppercase tracking-[0.2em]">Verified Drop</span>
                                                <span className="font-sans text-[10px] font-bold text-gray-400">2 DAYS AGO</span>
                                            </div>
                                            <h4 className="font-display text-heading line-clamp-1">Premium Gaming Keyboard Pro</h4>
                                            <div className="flex items-center gap-4">
                                                <span className="font-accent text-price text-gray-900">₹2,499</span>
                                                <div className="flex items-center gap-1 text-green-500 font-sans text-xs font-black uppercase">
                                                    <Zap className="w-3 h-3" /> +150 XP Earned
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </div>
        </PageTransition>
    );
};

export default Profile;
