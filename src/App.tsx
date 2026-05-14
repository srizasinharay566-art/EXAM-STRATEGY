/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { 
  BookOpen, 
  Bell, 
  Clock, 
  Zap, 
  CheckCircle2, 
  Circle, 
  ShieldCheck, 
  TrendingDown, 
  Sparkles, 
  Plus, 
  Info, 
  Search,
  Filter,
  ArrowRight, 
  LayoutDashboard, 
  ListTodo, 
  GraduationCap, 
  User,
  ChevronDown,
  ChevronUp,
  Loader2,
  Trash2,
  X,
  ExternalLink,
  SortAsc,
  CalendarDays,
  Target,
  Edit3,
  Clipboard,
  CheckCircle,
  MoreVertical,
  Frown,
  Coffee,
  BrainCircuit,
  MessageCircleQuestion,
  Quote,
  Rocket,
  Gem,
  Mic,
  StopCircle,
  MessageSquare
} from 'lucide-react';
import { motion, AnimatePresence, Reorder } from 'motion/react';
import React, { useState, useEffect } from 'react';
import { generateStudyPlan, StudyPlan, StudyTask } from './services/geminiService';

interface ProcrastinationAnswers {
  aim: string;
  consequence: string;
  ready: string;
  oneYear: string;
  proveSelf: string;
  financialInd: string;
  bestVersion: string;
}

interface InteractiveTask extends StudyTask {
  id: string;
  isCompleted: boolean;
  notes: string;
  rescheduledDate?: string;
}

interface InteractivePhase {
  name: string;
  description: string;
  tasks: InteractiveTask[];
  id: string;
}

interface InteractiveStudyPlan {
  phases: InteractivePhase[];
}

type TopicAccent = 'blue' | 'purple' | 'green' | 'zinc';

interface Topic {
  id: string;
  title: string;
  status: string;
  progress: number;
  accent: TopicAccent;
  category: 'STRONG' | 'WEAK' | 'NEW';
}

const INITIAL_TOPICS: Topic[] = [
  { id: '1', title: 'Mechanics I', status: '92% Accuracy', progress: 92, accent: 'green', category: 'STRONG' },
  { id: '2', title: 'Stoichiometry', status: '88% Accuracy', progress: 88, accent: 'green', category: 'STRONG' },
  { id: '3', title: 'Electromagnetism', status: 'Priority 1', progress: 35, accent: 'purple', category: 'WEAK' },
  { id: '4', title: 'Organic Redox', status: 'Concept Gap', progress: 20, accent: 'purple', category: 'WEAK' },
  { id: '5', title: 'Calculus II', status: 'Low Revision', progress: 45, accent: 'purple', category: 'WEAK' },
  { id: '6', title: 'Quantum Physics', status: 'Inactive', progress: 0, accent: 'blue', category: 'NEW' },
  { id: '7', title: 'Solid State', status: 'Inactive', progress: 0, accent: 'blue', category: 'NEW' },
  { id: '8', title: 'Coordinate Geometry', status: 'Inactive', progress: 0, accent: 'blue', category: 'NEW' },
];

export default function App() {
  const [expertise, setExpertise] = useState('Intermediate');
  const [daysLeft, setDaysLeft] = useState('120');
  const [studyPlan, setStudyPlan] = useState<InteractiveStudyPlan | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [expandedPhase, setExpandedPhase] = useState<number | null>(0);

  // Topics state
  const [topics, setTopics] = useState<Topic[]>(() => {
    const saved = localStorage.getItem('cognitive_edge_topics');
    return saved ? JSON.parse(saved) : INITIAL_TOPICS;
  });

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<Topic | null>(null);
  const [modalCategory, setModalCategory] = useState<Topic['category']>('NEW');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'STRONG' | 'WEAK' | 'NEW'>('ALL');
  const [sortBy, setSortBy] = useState<'TITLE' | 'PROGRESS_DESC' | 'PROGRESS_ASC'>('TITLE');

  // Daily Reminders State
  const [dailyGoal, setDailyGoal] = useState(() => localStorage.getItem('cognitive_edge_goal') || '');
  const [isGoalCompleted, setIsGoalCompleted] = useState(() => localStorage.getItem('cognitive_edge_goal_status') === 'true');

  // Procrastination State
  const [isProcrastinationModalOpen, setIsProcrastinationModalOpen] = useState(false);
  const [procrastinationAnswers, setProcrastinationAnswers] = useState<ProcrastinationAnswers>(() => {
    const saved = localStorage.getItem('cognitive_edge_procrastination');
    return saved ? JSON.parse(saved) : {
      aim: '',
      consequence: '',
      ready: '',
      oneYear: '',
      proveSelf: '',
      financialInd: '',
      bestVersion: ''
    };
  });

  // Manifestation State
  const [dailyManifestation, setDailyManifestation] = useState(() => localStorage.getItem('cognitive_edge_manifestation') || '');
  const [isManifestationModalOpen, setIsManifestationModalOpen] = useState(false);

  // Emotional Venting State
  const [isVentingModalOpen, setIsVentingModalOpen] = useState(false);
  const [ventingText, setVentingText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [ventingResponse, setVentingResponse] = useState('');
  const [isGeneratingVentingResponse, setIsGeneratingVentingResponse] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = () => {
        setVentingText(prev => prev + (prev ? ' ' : '') + '[Audio Session Recorded]');
      };

      recorder.start();
      setMediaRecorder(recorder);
      setIsRecording(true);
    } catch (err) {
      alert("Microphone access denied or not available. Please check browser permissions.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && isRecording) {
      mediaRecorder.stop();
      mediaRecorder.stream.getTracks().forEach(track => track.stop());
      setIsRecording(false);
    }
  };

  const handleVentingSubmit = async () => {
    if (!ventingText.trim()) return;
    setIsGeneratingVentingResponse(true);
    try {
      const { getVentingAdvice } = await import('./services/geminiService');
      const response = await getVentingAdvice(ventingText);
      setVentingResponse(response);
    } catch (err) {
      setVentingResponse("I hear you. It's okay to feel this way. Take a 5-minute break, then come back and let's tackle one small task together.");
    } finally {
      setIsGeneratingVentingResponse(false);
    }
  };

  useEffect(() => {
    localStorage.setItem('cognitive_edge_manifestation', dailyManifestation);
  }, [dailyManifestation]);

  useEffect(() => {
    localStorage.setItem('cognitive_edge_procrastination', JSON.stringify(procrastinationAnswers));
  }, [procrastinationAnswers]);

  useEffect(() => {
    localStorage.setItem('cognitive_edge_goal', dailyGoal);
    localStorage.setItem('cognitive_edge_goal_status', String(isGoalCompleted));
  }, [dailyGoal, isGoalCompleted]);

  useEffect(() => {
    localStorage.setItem('cognitive_edge_topics', JSON.stringify(topics));
  }, [topics]);

  const handleGeneratePlan = async () => {
    setIsGenerating(true);
    const weakTopicTitles = topics.filter(t => t.category === 'WEAK').map(t => t.title);
    try {
      const plan = await generateStudyPlan(expertise, daysLeft, weakTopicTitles.length > 0 ? weakTopicTitles : ["General Weaknesses"]);
      
      // Transform into interactive plan
      const interactivePlan: InteractiveStudyPlan = {
        phases: plan.phases.map((phase, pIdx) => ({
          ...phase,
          id: `phase-${pIdx}-${Date.now()}`,
          tasks: phase.tasks.map((task, tIdx) => ({
            ...task,
            id: `task-${pIdx}-${tIdx}-${Date.now()}`,
            isCompleted: false,
            notes: ''
          }))
        }))
      };

      setStudyPlan(interactivePlan);
      setExpandedPhase(0);
    } catch (error) {
      console.error(error);
    } finally {
      setIsGenerating(false);
    }
  };

  const toggleTaskCompletion = (phaseId: string, taskId: string) => {
    if (!studyPlan) return;
    setStudyPlan({
      ...studyPlan,
      phases: studyPlan.phases.map(p => p.id === phaseId ? {
        ...p,
        tasks: p.tasks.map(t => t.id === taskId ? { ...t, isCompleted: !t.isCompleted } : t)
      } : p)
    });
  };

  const updateTaskNotes = (phaseId: string, taskId: string, notes: string) => {
    if (!studyPlan) return;
    setStudyPlan({
      ...studyPlan,
      phases: studyPlan.phases.map(p => p.id === phaseId ? {
        ...p,
        tasks: p.tasks.map(t => t.id === taskId ? { ...t, notes } : t)
      } : p)
    });
  };

  const calculateOverallProgress = () => {
    if (!studyPlan) return 0;
    const allTasks = studyPlan.phases.flatMap(p => p.tasks);
    if (allTasks.length === 0) return 0;
    const completed = allTasks.filter(t => t.isCompleted).length;
    return Math.round((completed / allTasks.length) * 100);
  };

  const handleAddTopic = (category: Topic['category']) => {
    setModalCategory(category);
    setEditingTopic(null);
    setIsModalOpen(true);
  };

  const handleEditTopic = (topic: Topic) => {
    setEditingTopic(topic);
    setModalCategory(topic.category);
    setIsModalOpen(true);
  };

  const handleDeleteTopic = (id: string) => {
    setTopics(topics.filter(t => t.id !== id));
    setIsModalOpen(false);
  };

  const handleSaveTopic = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const title = formData.get('title') as string;
    const status = formData.get('status') as string;
    const progress = parseInt(formData.get('progress') as string) || 0;
    const accent = (formData.get('accent') as TopicAccent) || (modalCategory === 'STRONG' ? 'green' : modalCategory === 'WEAK' ? 'purple' : 'blue');

    if (editingTopic) {
      setTopics(topics.map(t => t.id === editingTopic.id ? { ...t, title, status, progress, accent } : t));
    } else {
      const newTopic: Topic = {
        id: crypto.randomUUID(),
        title,
        status,
        progress,
        accent,
        category: modalCategory
      };
      setTopics([...topics, newTopic]);
    }
    setIsModalOpen(false);
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-black selection:bg-secondary/30">
      {/* Header */}
      <header className="bg-black/50 backdrop-blur-md sticky top-0 z-50 border-b border-white/5">
        <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop py-5 flex justify-between items-center w-full">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center rotate-3 group-hover:rotate-0 transition-transform">
              <BookOpen className="text-black w-6 h-6 -rotate-3" />
            </div>
            <h1 className="text-xl md:text-2xl font-bold text-white tracking-tighter">Cognitive Edge</h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-3 bg-zinc-900/50 rounded-full px-4 py-2 border border-zinc-800/50">
              <div className="w-2 h-2 bg-accent-green rounded-full animate-pulse"></div>
              <span className="text-xs font-medium text-zinc-400">Strategy Sync Active</span>
            </div>
            <button className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 transition-colors group">
              <Bell className="w-5 h-5 text-zinc-400 group-hover:text-white" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-grow max-w-container-max mx-auto w-full px-margin-mobile md:px-margin-desktop py-stack-md md:py-stack-lg">
        {/* Hero Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10 text-center md:text-left"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-accent-blue/10 border border-accent-blue/20 rounded-full mb-4">
            <Sparkles className="w-3.5 h-3.5 text-accent-blue" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-accent-blue">Beta Access</span>
          </div>
          <h2 className="text-4xl md:text-6xl font-bold tracking-tighter text-white mb-4">Preparation Blueprint</h2>
          <p className="text-lg text-zinc-400 max-w-2xl leading-relaxed">
            Architect your academic success. Precision-mapped journey based on your current performance metrics.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Sidebar / Left Column */}
          <motion.div 
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="lg:col-span-4 flex flex-col gap-6"
          >
            {/* Daily Focus Reminder */}
            <motion.section variants={itemVariants} className="bento-card border border-accent-blue/20 bg-zinc-950/40 relative overflow-hidden">
              <div className="absolute -top-10 -right-10 w-32 h-32 bg-accent-blue/5 rounded-full blur-3xl"></div>
              <header className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-accent-blue/10 rounded-lg">
                  <Target className="w-4 h-4 text-accent-blue" />
                </div>
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Daily Focus</span>
              </header>

              <div className="space-y-4">
                <div className="relative">
                  <input 
                    type="text"
                    value={dailyGoal}
                    onChange={(e) => setDailyGoal(e.target.value)}
                    placeholder="Today's primary goal..."
                    className="w-full bg-zinc-900/50 border border-zinc-800 rounded-xl px-4 py-4 text-sm text-white focus:border-accent-blue focus:ring-1 focus:ring-accent-blue outline-none transition-all placeholder:text-zinc-700"
                  />
                  {dailyGoal && (
                    <button 
                      onClick={() => setIsGoalCompleted(!isGoalCompleted)}
                      className={`absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-lg transition-all active:scale-90 ${
                        isGoalCompleted ? 'bg-accent-green text-black' : 'bg-zinc-800 text-zinc-500 hover:text-white'
                      }`}
                    >
                      <ShieldCheck className="w-4 h-4" />
                    </button>
                  )}
                </div>
                
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <div className={`w-1.5 h-1.5 rounded-full ${isGoalCompleted ? 'bg-accent-green shadow-[0_0_8px_rgba(34,197,94,0.5)]' : 'bg-zinc-800'}`}></div>
                    <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest">
                      {isGoalCompleted ? 'Focus Achieved' : 'Tracking in progress'}
                    </span>
                  </div>
                  {isGoalCompleted && (
                    <motion.span 
                      initial={{ opacity: 0, x: 5 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="text-[9px] font-black text-accent-green uppercase tracking-widest"
                    >
                      Streak +1
                    </motion.span>
                  )}
                </div>
              </div>
            </motion.section>

            {/* Daily Manifestation */}
            <motion.section 
              variants={itemVariants} 
              onClick={() => setIsManifestationModalOpen(true)}
              className="bento-card border border-accent-green/20 bg-accent-green/5 hover:bg-accent-green/10 cursor-pointer transition-all active:scale-[0.98] group relative overflow-hidden"
            >
              <div className="absolute -top-10 -right-10 w-24 h-24 bg-accent-green/5 rounded-full blur-2xl group-hover:bg-accent-green/10 transition-all"></div>
              <header className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-accent-green/10 rounded-lg">
                  <Sparkles className="w-4 h-4 text-accent-green" />
                </div>
                <span className="text-[10px] font-black uppercase tracking-widest text-accent-green">Manifestation</span>
              </header>
              <div>
                <h4 className="text-white font-bold">Declare Your Success</h4>
                <p className="text-zinc-500 text-xs mt-1 italic">
                  {dailyManifestation ? `"${dailyManifestation.substring(0, 40)}${dailyManifestation.length > 40 ? '...' : ''}"` : 'What are you manifesting today?'}
                </p>
              </div>
              <div className="mt-4 flex items-center gap-2 group-hover:translate-x-1 transition-transform">
                <span className="text-[9px] font-black uppercase text-accent-green">Update Reality</span>
                <ArrowRight className="w-3 h-3 text-accent-green" />
              </div>
            </motion.section>

            {/* Procrastination Trigger */}
            <motion.section 
              variants={itemVariants} 
              onClick={() => setIsProcrastinationModalOpen(true)}
              className="bento-card border border-accent-purple/20 bg-accent-purple/5 hover:bg-accent-purple/10 cursor-pointer transition-all active:scale-[0.98] group overflow-hidden"
            >
              <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-accent-purple/5 rounded-full blur-3xl group-hover:bg-accent-purple/10 transition-all"></div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-accent-purple/20 rounded-lg">
                    <Coffee className="w-4 h-4 text-accent-purple" />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-accent-purple">Mental Energy</span>
                </div>
                <Frown className="w-4 h-4 text-accent-purple/40 group-hover:text-accent-purple transition-all" />
              </div>
              <div className="mt-4">
                <h4 className="text-white font-bold">Feeling lazy today?</h4>
                <p className="text-zinc-500 text-xs mt-1">Take 2 minutes to reset your perspective.</p>
              </div>
              <div className="mt-4 flex items-center gap-2 group-hover:translate-x-2 transition-transform">
                <span className="text-[10px] font-black uppercase text-accent-purple">Start Reset</span>
                <ArrowRight className="w-3.5 h-3.5 text-accent-purple" />
              </div>
            </motion.section>

            {/* Emotional Venting Trigger */}
            <motion.section 
              variants={itemVariants} 
              onClick={() => {
                setVentingResponse('');
                setVentingText('');
                setIsVentingModalOpen(true);
              }}
              className="bento-card border border-zinc-800 bg-zinc-900/10 hover:bg-zinc-900/30 cursor-pointer transition-all active:scale-[0.98] group relative overflow-hidden"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="p-2 bg-zinc-800 rounded-lg group-hover:bg-accent-blue/10 transition-colors">
                  <MessageSquare className="w-4 h-4 text-zinc-400 group-hover:text-accent-blue" />
                </div>
                <span className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-600">Emotional Release</span>
              </div>
              <h4 className="text-white font-bold">Heaviness in your mind?</h4>
              <p className="text-zinc-500 text-[11px] mt-1">Vent your frustrations and let it out.</p>
              <div className="mt-4 flex items-center gap-2 opacity-50 group-hover:opacity-100 transition-opacity">
                <div className="p-1.5 bg-zinc-800 rounded-md">
                  <Mic className="w-3 h-3 text-zinc-400" />
                </div>
                <div className="p-1.5 bg-zinc-800 rounded-md">
                  <Edit3 className="w-3 h-3 text-zinc-400" />
                </div>
                <span className="text-[9px] font-bold text-zinc-600 uppercase ml-auto">Restart Fresh</span>
              </div>
            </motion.section>

            {/* Timeline Section */}
            <motion.section variants={itemVariants} className="bento-card group">
              <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
                <Clock className="w-20 h-20 text-white" />
              </div>
              <header className="flex items-center gap-2 mb-6">
                <span className="text-xs font-bold uppercase tracking-widest text-zinc-500">Timeline</span>
              </header>
              <div className="space-y-4">
                <p className="text-3xl font-bold text-white leading-none">Exam Window</p>
                <div className="relative mt-2">
                  <input 
                    type="number" 
                    value={daysLeft}
                    onChange={(e) => setDaysLeft(e.target.value)}
                    className="w-full bg-zinc-900/50 border border-zinc-800 rounded-2xl px-5 py-4 text-2xl font-bold text-white focus:border-accent-blue focus:ring-1 focus:ring-accent-blue transition-all outline-none" 
                  />
                  <span className="absolute right-5 top-1/2 -translate-y-1/2 font-bold text-sm text-zinc-500">DAYS REMAINING</span>
                </div>
              </div>
            </motion.section>

            {/* Expertise Level Section */}
            <motion.section variants={itemVariants} className="bento-card">
              <header className="flex items-center gap-2 mb-6">
                <span className="text-xs font-bold uppercase tracking-widest text-zinc-500">Expertise Profile</span>
              </header>
              <div className="grid grid-cols-1 gap-3">
                {['Beginner', 'Intermediate', 'Advanced'].map((level) => (
                  <button 
                    key={level}
                    onClick={() => setExpertise(level)}
                    className={`flex items-center justify-between p-5 rounded-2xl border transition-all text-left group relative overflow-hidden ${
                      expertise === level 
                        ? 'border-accent-blue bg-accent-blue/5' 
                        : 'border-zinc-800 bg-zinc-900/30 hover:border-zinc-700'
                    }`}
                  >
                    <div className="relative z-10">
                      <p className={`font-bold transition-colors ${expertise === level ? 'text-accent-blue' : 'text-zinc-300'}`}>{level}</p>
                      <p className="text-[11px] text-zinc-500 mt-0.5">
                        {level === 'Beginner' && 'Fundamental baseline'}
                        {level === 'Intermediate' && 'Core concepts established'}
                        {level === 'Advanced' && 'Optimizing for peak performance'}
                      </p>
                    </div>
                    {expertise === level ? (
                      <div className="w-2 h-2 rounded-full bg-accent-blue shadow-[0_0_10px_#3b82f6]"></div>
                    ) : (
                      <div className="w-2 h-2 rounded-full border border-zinc-700"></div>
                    )}
                  </button>
                ))}
              </div>
            </motion.section>

            {/* Visual Accent Card */}
            <motion.div variants={itemVariants} className="bento-card bg-gradient-to-br from-accent-blue to-blue-900 border-none p-0">
               <div className="p-8 flex flex-col h-full justify-between min-h-[240px]">
                  <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-md">
                    <Zap className="text-white fill-white" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-white leading-tight mb-2">Accelerate Your Learning Path</h3>
                    <p className="text-white/70 text-sm">Automated scheduling based on cognitive load analysis.</p>
                  </div>
               </div>
            </motion.div>
          </motion.div>

          {/* Main Content Area */}
          <motion.div 
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="lg:col-span-8 flex flex-col gap-6"
          >
            <section className="bento-card bg-zinc-950/50 flex flex-col h-full">
              <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6 mb-10">
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2 block">Knowledge Graph</span>
                  <h3 className="text-3xl font-bold text-white">Subject Categorization</h3>
                  <p className="text-zinc-400 mt-2">Dynamic allocation of focus based on historical accuracy.</p>
                </div>
                
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  {/* Search Bar */}
                  <div className="relative w-full sm:w-64">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                    <input 
                      type="text"
                      placeholder="Search topics..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl pl-11 pr-4 py-3 text-sm text-white focus:border-accent-blue focus:ring-1 focus:ring-accent-blue outline-none transition-all placeholder:text-zinc-600"
                    />
                  </div>

                  {/* Filter Pills */}
                  <div className="flex items-center bg-zinc-900 p-1 rounded-2xl border border-zinc-800">
                    {(['ALL', 'STRONG', 'WEAK', 'NEW'] as const).map((filter) => (
                      <button
                        key={filter}
                        onClick={() => setActiveFilter(filter)}
                        className={`px-4 py-2 rounded-xl text-[10px] font-black tracking-widest uppercase transition-all ${
                          activeFilter === filter 
                            ? 'bg-white text-black' 
                            : 'text-zinc-500 hover:text-white'
                        }`}
                      >
                        {filter}
                      </button>
                    ))}
                  </div>

                  {/* Sort Selector */}
                  <div className="flex items-center gap-2 bg-zinc-900 px-3 py-2 rounded-2xl border border-zinc-800">
                    <SortAsc className="w-4 h-4 text-zinc-500" />
                    <select 
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as any)}
                      className="bg-transparent text-[10px] font-black uppercase tracking-widest text-zinc-300 outline-none cursor-pointer"
                    >
                      <option value="TITLE" className="bg-zinc-900">Name</option>
                      <option value="PROGRESS_DESC" className="bg-zinc-900">Progress High</option>
                      <option value="PROGRESS_ASC" className="bg-zinc-900">Progress Low</option>
                    </select>
                  </div>
                </div>

                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl px-5 py-3 flex items-center gap-3">
                  <div className="flex -space-x-2">
                    {[1, 2, 3].map(i => (
                      <div key={i} className="w-6 h-6 rounded-full bg-zinc-800 border-2 border-black" />
                    ))}
                  </div>
                  <span className="text-xs font-black text-white">42 TOPICS ANALYZED</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 flex-grow">
                {/* Column: STRONG */}
                {(activeFilter === 'ALL' || activeFilter === 'STRONG') && (
                  <div className="flex flex-col h-full bg-zinc-900/20 rounded-[24px] border border-zinc-800/50 overflow-hidden">
                    <div className="p-5 border-b border-zinc-800/50 flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-widest text-accent-green flex items-center gap-2">
                        <ShieldCheck className="w-3.5 h-3.5" /> MASTERED
                      </span>
                      <span className="text-[10px] font-bold text-zinc-500">{topics.filter(t => t.category === 'STRONG').length} UNIT(S)</span>
                    </div>
                    <div className="p-4 flex flex-col gap-3 overflow-y-auto max-h-[420px] custom-scrollbar">
                      {topics
                        .filter(t => t.category === 'STRONG')
                        .filter(t => t.title.toLowerCase().includes(searchTerm.toLowerCase()) || t.status.toLowerCase().includes(searchTerm.toLowerCase()))
                        .sort((a, b) => {
                          if (sortBy === 'TITLE') return a.title.localeCompare(b.title);
                          if (sortBy === 'PROGRESS_DESC') return b.progress - a.progress;
                          return a.progress - b.progress;
                        })
                        .map((topic) => (
                          <TopicCard 
                            key={topic.id} 
                            title={topic.title} 
                            status={topic.status} 
                            progress={topic.progress}
                            accent={topic.accent} 
                            onClick={() => handleEditTopic(topic)}
                          />
                        ))}
                      <AddButton onClick={() => handleAddTopic('STRONG')} />
                    </div>
                  </div>
                )}

                {/* Column: WEAK */}
                {(activeFilter === 'ALL' || activeFilter === 'WEAK') && (
                  <div className="flex flex-col h-full bg-zinc-900/20 rounded-[24px] border border-zinc-800/50 overflow-hidden">
                    <div className="p-5 border-b border-zinc-800/50 flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-widest text-accent-purple flex items-center gap-2">
                        <TrendingDown className="w-3.5 h-3.5" /> CRITICAL
                      </span>
                      <span className="text-[10px] font-bold text-zinc-500">{topics.filter(t => t.category === 'WEAK').length} UNIT(S)</span>
                    </div>
                    <div className="p-4 flex flex-col gap-3 overflow-y-auto max-h-[420px] custom-scrollbar">
                      {topics
                        .filter(t => t.category === 'WEAK')
                        .filter(t => t.title.toLowerCase().includes(searchTerm.toLowerCase()) || t.status.toLowerCase().includes(searchTerm.toLowerCase()))
                        .sort((a, b) => {
                          if (sortBy === 'TITLE') return a.title.localeCompare(b.title);
                          if (sortBy === 'PROGRESS_DESC') return b.progress - a.progress;
                          return a.progress - b.progress;
                        })
                        .map((topic) => (
                          <TopicCard 
                            key={topic.id} 
                            title={topic.title} 
                            status={topic.status} 
                            progress={topic.progress}
                            accent={topic.accent} 
                            onClick={() => handleEditTopic(topic)}
                          />
                        ))}
                      <AddButton onClick={() => handleAddTopic('WEAK')} />
                    </div>
                  </div>
                )}

                {/* Column: NEW */}
                {(activeFilter === 'ALL' || activeFilter === 'NEW') && (
                  <div className="flex flex-col h-full bg-zinc-900/20 rounded-[24px] border border-zinc-800/50 overflow-hidden">
                    <div className="p-5 border-b border-zinc-800/50 flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-widest text-accent-blue flex items-center gap-2">
                        <Sparkles className="w-3.5 h-3.5" /> DISCOVERY
                      </span>
                      <span className="text-[10px] font-bold text-zinc-500">{topics.filter(t => t.category === 'NEW').length} UNIT(S)</span>
                    </div>
                    <div className="p-4 flex flex-col gap-3 overflow-y-auto max-h-[420px] custom-scrollbar">
                      {topics
                        .filter(t => t.category === 'NEW')
                        .filter(t => t.title.toLowerCase().includes(searchTerm.toLowerCase()) || t.status.toLowerCase().includes(searchTerm.toLowerCase()))
                        .sort((a, b) => {
                          if (sortBy === 'TITLE') return a.title.localeCompare(b.title);
                          if (sortBy === 'PROGRESS_DESC') return b.progress - a.progress;
                          return a.progress - b.progress;
                        })
                        .map((topic) => (
                          <TopicCard 
                            key={topic.id} 
                            title={topic.title} 
                            status={topic.status} 
                            progress={topic.progress}
                            accent={topic.accent} 
                            onClick={() => handleEditTopic(topic)}
                          />
                        ))}
                      <AddButton onClick={() => handleAddTopic('NEW')} />
                    </div>
                  </div>
                )}
              </div>

              {/* Action Area */}
              <div className="mt-10 pt-8 border-t border-zinc-800">
                <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                  <div className="flex items-center gap-4 text-zinc-500">
                    <div className="w-10 h-10 rounded-full bg-zinc-900 flex items-center justify-center">
                      <Info className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-medium max-w-xs leading-relaxed">
                      AI is recalculating your weak-point trajectory. Generation will take approximately 12 seconds.
                    </p>
                  </div>
                  <button 
                    onClick={handleGeneratePlan}
                    disabled={isGenerating}
                    className="w-full md:w-auto bg-white text-black px-12 py-5 rounded-2xl font-black text-sm uppercase tracking-widest hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        Initialize Strategy
                        <ArrowRight className="w-5 h-5" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </section>

            {/* Study Plan Section */}
            <AnimatePresence>
              {studyPlan && (
                <motion.section 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="bento-card bg-zinc-950/50 flex flex-col overflow-hidden"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-widest text-secondary mb-2 block">Personalized Strategy</span>
                      <h3 className="text-3xl font-bold text-white">Your AI-Generated Road Map</h3>
                    </div>

                    {/* Progress Visualization */}
                    <div className="flex items-center gap-6 bg-zinc-900/50 p-4 rounded-2xl border border-zinc-800/50">
                      <div className="relative w-16 h-16 flex items-center justify-center">
                        <svg className="w-full h-full -rotate-90">
                          <circle 
                            cx="32" cy="32" r="28" 
                            className="stroke-zinc-800 fill-none stroke-[4]"
                          />
                          <motion.circle 
                            cx="32" cy="32" r="28" 
                            className="stroke-accent-blue fill-none stroke-[4]"
                            strokeDasharray="175.929"
                            initial={{ strokeDashoffset: 175.929 }}
                            animate={{ strokeDashoffset: 175.929 * (1 - calculateOverallProgress() / 100) }}
                            transition={{ duration: 1, ease: "easeOut" }}
                            strokeLinecap="round"
                          />
                        </svg>
                        <span className="absolute text-[10px] font-black text-white">{calculateOverallProgress()}%</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest leading-none mb-1">Overall Progress</span>
                        <span className="text-lg font-bold text-white leading-none">
                          {studyPlan.phases.flatMap(p => p.tasks).filter(t => t.isCompleted).length} / {studyPlan.phases.flatMap(p => p.tasks).length}
                        </span>
                        <span className="text-[9px] text-zinc-500 font-bold uppercase mt-1">Tasks Completed</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {studyPlan.phases.map((phase, idx) => (
                      <div key={phase.id} className="border border-zinc-800 rounded-2xl overflow-hidden bg-zinc-900/20">
                        <button 
                          onClick={() => setExpandedPhase(expandedPhase === idx ? null : idx)}
                          className="w-full p-5 flex items-center justify-between text-left hover:bg-zinc-800/30 transition-colors"
                        >
                          <div className="flex items-center gap-4">
                            <div className="w-1.5 h-10 bg-accent-blue/20 rounded-full overflow-hidden">
                              <motion.div 
                                initial={{ height: 0 }}
                                animate={{ height: `${(phase.tasks.filter(t => t.isCompleted).length / phase.tasks.length) * 100}%` }}
                                className="w-full bg-accent-blue"
                              />
                            </div>
                            <div>
                              <h4 className="font-bold text-white text-lg">{phase.name}</h4>
                              <p className="text-zinc-500 text-sm mt-1">{phase.description}</p>
                            </div>
                          </div>
                          {expandedPhase === idx ? <ChevronUp className="w-5 h-5 text-zinc-500" /> : <ChevronDown className="w-5 h-5 text-zinc-500" />}
                        </button>
                        
                        <AnimatePresence>
                          {expandedPhase === idx && (
                            <motion.div 
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              className="overflow-hidden"
                            >
                              <div className="p-5 pt-0 border-t border-zinc-800/50 space-y-4 mt-4">
                                {phase.tasks.map((task) => (
                                  <div 
                                    key={task.id} 
                                    className={`p-5 rounded-xl border transition-all ${
                                      task.isCompleted 
                                        ? 'bg-accent-green/5 border-accent-green/20' 
                                        : 'bg-zinc-900/50 border-zinc-800/50 hover:border-zinc-700'
                                    }`}
                                  >
                                    <div className="flex items-start justify-between gap-4">
                                      <div className="flex items-start gap-4">
                                        <button 
                                          onClick={() => toggleTaskCompletion(phase.id, task.id)}
                                          className={`mt-0.5 w-6 h-6 rounded-lg flex items-center justify-center transition-all ${
                                            task.isCompleted ? 'bg-accent-green text-black' : 'bg-zinc-800 border border-zinc-700 text-transparent hover:border-zinc-500'
                                          }`}
                                        >
                                          <CheckCircle2 className="w-4 h-4" />
                                        </button>
                                        <div>
                                          <p className={`font-bold text-sm uppercase tracking-wider transition-all ${task.isCompleted ? 'text-accent-green line-through opacity-60' : 'text-accent-blue'}`}>
                                            {task.title}
                                          </p>
                                          <p className={`text-sm mt-2 leading-relaxed transition-all ${task.isCompleted ? 'text-zinc-600' : 'text-zinc-400'}`}>
                                            {task.details}
                                          </p>
                                        </div>
                                      </div>

                                      <div className="flex items-center gap-2">
                                        <button className="p-2 rounded-lg bg-zinc-800/50 text-zinc-500 hover:text-white transition-all">
                                          <CalendarDays className="w-4 h-4" />
                                        </button>
                                        <button className="p-2 rounded-lg bg-zinc-800/50 text-zinc-500 hover:text-white transition-all">
                                          <MoreVertical className="w-4 h-4" />
                                        </button>
                                      </div>
                                    </div>
                                    
                                    {/* Task Notes */}
                                    <div className="mt-4 flex flex-col gap-2">
                                      <div className="relative">
                                        <div className="absolute left-3 top-3 text-zinc-600">
                                          <Edit3 className="w-3.5 h-3.5" />
                                        </div>
                                        <textarea
                                          value={task.notes}
                                          onChange={(e) => updateTaskNotes(phase.id, task.id, e.target.value)}
                                          placeholder="Add personal study notes..."
                                          className="w-full bg-zinc-950/30 border border-zinc-800/50 rounded-xl pl-9 pr-4 py-3 text-xs text-zinc-400 focus:border-accent-blue/30 focus:ring-1 focus:ring-accent-blue/30 outline-none transition-all placeholder:text-zinc-800 resize-none min-h-[60px]"
                                        />
                                      </div>
                                    </div>

                                    {task.resources && task.resources.length > 0 && (
                                      <div className="mt-4 pt-4 border-t border-zinc-800/30 flex flex-wrap gap-2">
                                        {task.resources.map((resource, rIdx) => (
                                          <a 
                                            key={rIdx}
                                            href={resource.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-800/50 hover:bg-zinc-800 text-xs font-medium text-zinc-300 hover:text-white border border-zinc-700/50 transition-all"
                                          >
                                            <ExternalLink className="w-3.5 h-3.5" />
                                            {resource.label}
                                          </a>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    ))}
                  </div>
                </motion.section>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </main>

      {/* Emotional Venting Modal */}
      <AnimatePresence>
        {isVentingModalOpen && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsVentingModalOpen(false)}
              className="absolute inset-0 bg-black/90 backdrop-blur-md"
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="relative w-full max-w-2xl bg-zinc-950 border border-zinc-800 rounded-[32px] p-8 md:p-12 shadow-2xl overflow-y-auto max-h-[90vh] custom-scrollbar"
            >
              <button 
                onClick={() => setIsVentingModalOpen(false)}
                className="absolute top-8 right-8 text-zinc-500 hover:text-white transition-colors"
              >
                <X className="w-6 h-6" />
              </button>

              <div className="mb-10 text-center">
                <div className="inline-flex p-4 bg-accent-blue/10 rounded-2xl mb-6">
                  <MessageSquare className="w-8 h-8 text-accent-blue" />
                </div>
                <h3 className="text-3xl font-black text-white tracking-tight mb-2">Unload Your Mind</h3>
                <p className="text-zinc-500 text-sm max-w-md mx-auto leading-relaxed">
                  Put out whatever you are feeling—anger, frustration, guilt, or regret. This space is yours. No judgment.
                </p>
              </div>

              {!ventingResponse ? (
                <div className="space-y-8">
                  <div className="relative">
                    <textarea
                      value={ventingText}
                      onChange={(e) => setVentingText(e.target.value)}
                      placeholder="Type out your problems, frustrations, or that anger sitting in your chest..."
                      className="w-full bg-zinc-900/30 border border-zinc-800 rounded-2xl px-6 py-6 text-white text-lg placeholder:text-zinc-800 outline-none focus:border-accent-blue/50 focus:ring-1 focus:ring-accent-blue/50 transition-all resize-none min-h-[200px] leading-relaxed"
                    />
                    
                    <div className="absolute right-4 bottom-4 flex items-center gap-2">
                       {isRecording ? (
                         <button 
                          onClick={stopRecording}
                          className="flex items-center gap-2 px-4 py-2 bg-error text-white rounded-xl text-[10px] font-black uppercase tracking-widest animate-pulse"
                         >
                           <StopCircle className="w-3.5 h-3.5" />
                           Stop Recording
                         </button>
                       ) : (
                         <button 
                          onClick={startRecording}
                          className="flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
                         >
                           <Mic className="w-3.5 h-3.5" />
                           Record Voice
                         </button>
                       )}
                    </div>
                  </div>

                  <button 
                    onClick={handleVentingSubmit}
                    disabled={!ventingText.trim() || isGeneratingVentingResponse}
                    className="w-full bg-white text-black py-5 rounded-2xl font-black text-sm uppercase tracking-widest hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3 disabled:opacity-30 shadow-[0_0_20px_rgba(255,255,255,0.1)]"
                  >
                    {isGeneratingVentingResponse ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Listening and Processing...
                      </>
                    ) : (
                      <>
                        Release it to the void
                        <Target className="w-5 h-5 text-accent-blue" />
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-8"
                >
                  <div className="bg-accent-blue/5 border border-accent-blue/20 p-8 rounded-[24px]">
                    <Quote className="w-6 h-6 text-accent-blue/40 mb-4" />
                    <p className="text-zinc-300 text-lg italic leading-relaxed">
                      {ventingResponse}
                    </p>
                  </div>

                  <div className="flex flex-col gap-4">
                    <button 
                      onClick={() => setIsVentingModalOpen(false)}
                      className="w-full bg-white text-black py-5 rounded-2xl font-black text-sm uppercase tracking-widest hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3"
                    >
                      <Rocket className="w-5 h-5 text-accent-blue" />
                      Restart with Focus
                    </button>
                    <button 
                      onClick={() => setVentingResponse('')}
                      className="text-[10px] font-black text-zinc-600 uppercase tracking-widest hover:text-white transition-colors"
                    >
                      I have more to say
                    </button>
                  </div>
                </motion.div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Manifestation Modal */}
      <AnimatePresence>
        {isManifestationModalOpen && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsManifestationModalOpen(false)}
              className="absolute inset-0 bg-black/90 backdrop-blur-xl"
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="relative w-full max-w-lg bg-zinc-950 border border-zinc-800 rounded-[32px] p-8 md:p-10 shadow-2xl overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-6">
                <button onClick={() => setIsManifestationModalOpen(false)} className="text-zinc-500 hover:text-white transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="mb-10 text-center">
                <div className="inline-flex p-4 bg-accent-green/10 rounded-2xl mb-6">
                  <Gem className="w-8 h-8 text-accent-green" />
                </div>
                <h3 className="text-3xl font-black text-white tracking-tight mb-2">Daily Manifestation</h3>
                <p className="text-zinc-500 text-sm max-w-xs mx-auto leading-relaxed">
                  The words you speak to yourself define your reality. Write your declaration for today.
                </p>
              </div>

              <div className="space-y-6">
                <div className="relative group">
                  <label className="block text-[10px] font-black text-accent-green uppercase tracking-[0.2em] mb-4 text-center">
                    I AM...
                  </label>
                  <textarea
                    autoFocus
                    value={dailyManifestation}
                    onChange={(e) => setDailyManifestation(e.target.value)}
                    placeholder="e.g. I am consistently outperforming my expectations and mastering complex concepts with ease."
                    className="w-full bg-zinc-900/50 border border-zinc-800 rounded-2xl px-6 py-6 text-white text-center text-lg md:text-xl font-bold placeholder:text-zinc-800 outline-none focus:border-accent-green focus:ring-1 focus:ring-accent-green transition-all resize-none min-h-[160px] leading-relaxed"
                  />
                </div>

                <button 
                  onClick={() => setIsManifestationModalOpen(false)}
                  className="w-full bg-accent-green text-black py-5 rounded-2xl font-black text-sm uppercase tracking-widest hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3 shadow-[0_0_20px_rgba(34,197,94,0.3)]"
                >
                  <Sparkles className="w-5 h-5" />
                  Seal the Intention
                </button>
                
                <p className="text-center text-[10px] font-bold text-zinc-600 uppercase tracking-widest">
                  Visualization is the first step of construction.
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Procrastination Buster Modal */}
      <AnimatePresence>
        {isProcrastinationModalOpen && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsProcrastinationModalOpen(false)}
              className="absolute inset-0 bg-black/90 backdrop-blur-md"
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-2xl max-h-[85vh] bg-zinc-950 border border-zinc-800 rounded-[32px] p-8 md:p-12 shadow-2xl overflow-y-auto custom-scrollbar"
            >
              <button 
                onClick={() => setIsProcrastinationModalOpen(false)}
                className="absolute top-8 right-8 text-zinc-500 hover:text-white transition-colors"
              >
                <X className="w-6 h-6" />
              </button>

              <div className="mb-12 text-center">
                <div className="inline-flex p-3 bg-accent-purple/10 rounded-2xl mb-6">
                  <BrainCircuit className="w-8 h-8 text-accent-purple" />
                </div>
                <h2 className="text-4xl font-black text-white tracking-tight mb-4">Perspective Reset</h2>
                <p className="text-zinc-500 text-sm max-w-md mx-auto leading-relaxed">
                  Procrastination is often a defense mechanism. Face the truth to regain your agency.
                </p>
              </div>

              <div className="space-y-12">
                {[
                  { id: 'aim', question: 'What is your ultimate aim?', sub: 'The goal you promised yourself you would achieve.' },
                  { id: 'consequence', question: 'What will be the consequence of this procrastination?', sub: 'Be honest about the wasted potential and missed windows.' },
                  { id: 'ready', question: 'Are you ready to face those consequences?', sub: 'Regret is far heavier than discipline.' },
                  { id: 'oneYear', question: 'Where do you see yourself in 1 year?', sub: 'Imagine two paths: one with work, one with delays.' },
                  { id: 'proveSelf', question: 'Don\'t you want to prove yourself by giving 100%?', sub: 'The satisfaction of knowing you left nothing on the table.' },
                  { id: 'financialInd', question: 'Don\'t you want to be financially independent?', sub: 'Freedom is earned through the work you do today.' },
                  { id: 'bestVersion', question: 'Don\'t you want to be the best version of yourself?', sub: 'Your future self is watching you right now.' },
                ].map((q, idx) => (
                  <div key={q.id} className="relative group">
                    <div className="flex items-start gap-6">
                      <span className="text-4xl font-black text-zinc-800/50 group-hover:text-accent-purple/20 transition-colors">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="flex-grow">
                        <label className="block text-lg font-bold text-white mb-2 leading-tight">
                          {q.question}
                        </label>
                        <p className="text-zinc-500 text-xs uppercase tracking-widest font-black mb-4">
                          {q.sub}
                        </p>
                        <textarea
                          value={(procrastinationAnswers as any)[q.id]}
                          onChange={(e) => setProcrastinationAnswers({ ...procrastinationAnswers, [q.id]: e.target.value })}
                          className="w-full bg-zinc-900/50 border border-zinc-800 rounded-2xl px-6 py-4 text-white placeholder:text-zinc-700 outline-none focus:border-accent-purple focus:ring-1 focus:ring-accent-purple transition-all resize-none min-h-[100px]"
                          placeholder="Write your honest answer here..."
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-16 pt-8 border-t border-zinc-800 flex flex-col items-center gap-6">
                <button 
                  onClick={() => setIsProcrastinationModalOpen(false)}
                  className="w-full bg-white text-black py-5 rounded-2xl font-black text-sm uppercase tracking-widest hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3"
                >
                  <Rocket className="w-5 h-5 text-accent-purple" />
                  I'm ready to resume
                </button>
                <div className="flex items-center gap-2 text-zinc-600">
                  <Quote className="w-3.5 h-3.5" />
                  <p className="text-[10px] font-bold uppercase tracking-widest italic">
                    "The pain of discipline is far less than the pain of regret."
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Topic Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-3xl p-8 shadow-2xl overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-4">
                <button onClick={() => setIsModalOpen(false)} className="text-zinc-500 hover:text-white transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="mb-6">
                <span className="text-[10px] font-black uppercase tracking-widest text-secondary mb-2 block">
                  {editingTopic ? 'Refine Topic' : `New ${modalCategory} Topic`}
                </span>
                <h3 className="text-2xl font-bold text-white tracking-tight">
                  {editingTopic ? 'Edit Topic' : 'Add Knowledge Unit'}
                </h3>
              </div>

              <form onSubmit={handleSaveTopic} className="space-y-6">
                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-2">Topic Title</label>
                  <input 
                    name="title"
                    required
                    defaultValue={editingTopic?.title}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-accent-blue focus:ring-1 focus:ring-accent-blue outline-none transition-all"
                    placeholder="e.g. Quantum Mechanics"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-2">Performance Description</label>
                  <input 
                    name="status"
                    required
                    defaultValue={editingTopic?.status}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-accent-blue focus:ring-1 focus:ring-accent-blue outline-none transition-all"
                    placeholder="e.g. 85% Accuracy or Phase 1"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-2">Progress / Accuracy (%)</label>
                  <input 
                    name="progress"
                    type="range"
                    min="0"
                    max="100"
                    defaultValue={editingTopic?.progress || 0}
                    className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-accent-blue mb-2"
                  />
                  <div className="flex justify-between">
                    <span className="text-[10px] text-zinc-500 font-bold">0%</span>
                    <span className="text-[10px] text-zinc-500 font-bold">100%</span>
                  </div>
                </div>
                
                <div className="flex items-center justify-between pt-4 gap-4">
                  {editingTopic && (
                    <button 
                      type="button"
                      onClick={() => handleDeleteTopic(editingTopic.id)}
                      className="flex items-center gap-2 text-error text-xs font-bold uppercase tracking-widest hover:bg-error/10 p-3 rounded-xl transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete
                    </button>
                  )}
                  <button 
                    type="submit"
                    className="flex-grow bg-white text-black py-4 rounded-xl font-bold text-sm uppercase tracking-widest hover:scale-[1.02] transition-all"
                  >
                    Save Topic
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Mobile Navigation */}
      <footer className="lg:hidden fixed bottom-6 left-1/2 -translate-x-1/2 w-[90%] z-50 flex justify-around items-center px-4 py-3 bg-zinc-900/80 backdrop-blur-xl border border-white/10 rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
        <NavButton icon={LayoutDashboard} label="Home" />
        <NavButton icon={ListTodo} label="Sync" active />
        <NavButton icon={GraduationCap} label="Labs" />
        <NavButton icon={User} label="Vault" />
      </footer>
    </div>
  );
}

function TopicCard({ title, status, progress, accent = 'zinc', onClick }: { title: string; status: string; progress: number; accent?: TopicAccent; onClick?: () => void; key?: string }) {
  const accentColors = {
    blue: 'border-accent-blue/30 text-accent-blue bg-accent-blue/5',
    purple: 'border-accent-purple/30 text-accent-purple bg-accent-purple/5',
    green: 'border-accent-green/30 text-accent-green bg-accent-green/5',
    zinc: 'border-zinc-800 text-zinc-400 bg-zinc-900/50'
  };

  const barColors = {
    blue: 'bg-accent-blue',
    purple: 'bg-accent-purple',
    green: 'bg-accent-green',
    zinc: 'bg-zinc-600'
  };

  return (
    <div 
      onClick={onClick}
      className="p-4 bg-zinc-900 border border-zinc-800 rounded-2xl hover:border-zinc-600 transition-all cursor-pointer group active:scale-[0.98]"
    >
      <div className="flex justify-between items-start mb-2">
        <p className="font-bold text-white text-sm group-hover:text-accent-blue transition-colors leading-tight">{title}</p>
        <div className={`w-1.5 h-1.5 rounded-full ${accent === 'blue' ? 'bg-accent-blue' : accent === 'purple' ? 'bg-accent-purple' : accent === 'green' ? 'bg-accent-green' : 'bg-zinc-600'}`}></div>
      </div>
      
      {/* Progress Bar */}
      <div className="w-full h-1 bg-zinc-800/50 rounded-full mb-3 overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          className={`h-full ${barColors[accent]}`}
        />
      </div>

      <div className={`inline-flex px-2 py-0.5 rounded-md border text-[10px] font-black tracking-wider uppercase ${accentColors[accent]}`}>
        {status}
      </div>
    </div>
  );
}

function AddButton({ onClick }: { onClick?: () => void }) {
  return (
    <button 
      onClick={onClick}
      className="w-full py-5 rounded-2xl border-2 border-zinc-800 border-dashed flex items-center justify-center text-zinc-600 hover:bg-zinc-800/50 hover:text-white hover:border-zinc-600 transition-all active:scale-[0.98]"
    >
      <Plus className="w-5 h-5" />
    </button>
  );
}

function NavButton({ icon: Icon, label, active = false }: { icon: any; label: string; active?: boolean }) {
  return (
    <div className={`flex flex-col items-center justify-center p-2 rounded-2xl transition-all cursor-pointer ${
      active ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
    }`}>
      <div className={`p-2 rounded-xl transition-all ${active ? 'bg-white/10' : ''}`}>
        <Icon className="w-5 h-5" />
      </div>
      <span className="text-[9px] font-black uppercase tracking-widest mt-1">{label}</span>
    </div>
  );
}
