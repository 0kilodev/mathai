import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Calculator, Send, Sparkles, RefreshCw, ChevronRight, Info, Settings, X, Moon, Sun, HelpCircle, BookOpen, Layers, User, Camera } from 'lucide-react';
import Markdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import { solveMathExpression, MathSolution } from './lib/gemini';
import { SCHWARZSCHILD_SOLUTION } from './lib/precalculated';
import { Graph3D, Graph3DHandle } from './components/Graph3D';
import { useTheme } from './context/ThemeContext';

const DEFAULT_SOLUTION: MathSolution = SCHWARZSCHILD_SOLUTION;

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [stageInput, setStageInput] = useState('Schwarzschild');
  const [actorInput, setActorInput] = useState('0.5 * cos(2 * u)');
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('Solving manifold...');
  const [solution, setSolution] = useState<MathSolution | null>(DEFAULT_SOLUTION);
  const [error, setError] = useState<string | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isManualOpen, setIsManualOpen] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [selectedModel, setSelectedModel] = useState('gemini-flash-latest');

  // Range states
  const [uRange, setURange] = useState<[number, number]>([DEFAULT_SOLUTION.boundaries.uMin, DEFAULT_SOLUTION.boundaries.uMax]);
  const [vRange, setVRange] = useState<[number, number]>([DEFAULT_SOLUTION.boundaries.vMin, DEFAULT_SOLUTION.boundaries.vMax]);
  const [wRange, setWRange] = useState<[number, number]>([DEFAULT_SOLUTION.boundaries.wMin, DEFAULT_SOLUTION.boundaries.wMax]);
  const [showAxes, setShowAxes] = useState(true);
  const [showGrids, setShowGrids] = useState(true);
  const graphRef = React.useRef<Graph3DHandle>(null);

  const handleScreenshot = () => {
    if (graphRef.current) {
      const dataUrl = graphRef.current.takeScreenshot();
      if (dataUrl) {
        const link = document.createElement('a');
        link.download = `manifold-explorer-${Date.now()}.png`;
        link.href = dataUrl;
        link.click();
      }
    }
  };

  const handleSolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stageInput.trim() && !actorInput.trim()) return;

    setLoading(true);
    setLoadingMessage('Consulting the AI solver...');
    setError(null);
    
    const loadingInterval = setInterval(() => {
      const messages = [
        'Calculating metric tensor...',
        'Mapping coordinate system...',
        'Warping the actor manifold...',
        'Generating 3D visualization...',
        'Almost there, finalizing geometry...'
      ];
      setLoadingMessage(prev => {
        const currentIndex = messages.indexOf(prev);
        return messages[(currentIndex + 1) % messages.length];
      });
    }, 4000);

    try {
      const result = await solveMathExpression(stageInput, actorInput, apiKey, selectedModel);
      setSolution(result);
      // Initialize ranges from AI response
      setURange([result.boundaries.uMin, result.boundaries.uMax]);
      setVRange([result.boundaries.vMin, result.boundaries.vMax]);
      setWRange([result.boundaries.wMin, result.boundaries.wMax]);
    } catch (err) {
      console.error(err);
      setError('Failed to explore the manifold. The AI solver might be overloaded or the expression is too complex.');
    } finally {
      clearInterval(loadingInterval);
      setLoading(false);
    }
  };

  return (
    <div className={`min-h-screen transition-colors duration-300 ${theme === 'dark' ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'} font-sans selection:bg-blue-500/30`}>
      {/* Header */}
      <header className={`border-b ${theme === 'dark' ? 'border-slate-800 bg-slate-900/50' : 'border-slate-200 bg-white/50'} backdrop-blur-md sticky top-0 z-50`}>
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 p-2 rounded-lg shadow-lg shadow-blue-500/20">
              <Calculator className="w-5 h-5 text-white" />
            </div>
            <h1 className={`text-xl font-bold tracking-tight ${theme === 'dark' ? 'bg-gradient-to-r from-white to-slate-400' : 'bg-gradient-to-r from-slate-900 to-slate-600'} bg-clip-text text-transparent`}>
              MathAI 3D
            </h1>
          </div>
            <div className="flex items-center gap-4">
              <div className={`hidden md:flex items-center gap-2 px-3 py-1 rounded-full border ${theme === 'dark' ? 'bg-slate-800/50 border-slate-700 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-500'} text-[10px] font-mono uppercase tracking-wider`}>
                <Sparkles className="w-3 h-3" />
                {selectedModel}
              </div>
              <button 
                onClick={() => setIsManualOpen(true)}
              className={`p-2 rounded-lg transition-colors ${theme === 'dark' ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-600'}`}
              title="How to use"
            >
              <HelpCircle className="w-5 h-5" />
            </button>
            <button 
              onClick={() => setIsSettingsOpen(true)}
              className={`p-2 rounded-lg transition-colors ${theme === 'dark' ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-600'}`}
              title="Settings"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Manual Modal */}
      <AnimatePresence>
        {isManualOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsManualOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className={`relative w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden ${theme === 'dark' ? 'bg-slate-900 border border-slate-800' : 'bg-white border border-slate-200'}`}
            >
              <div className={`flex items-center justify-between px-6 py-4 border-b ${theme === 'dark' ? 'border-slate-800' : 'border-slate-200'}`}>
                <div className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-blue-500" />
                  <h3 className="font-bold text-lg">Manifold Explorer Manual</h3>
                </div>
                <button 
                  onClick={() => setIsManualOpen(false)}
                  className={`p-1 rounded-lg transition-colors ${theme === 'dark' ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-600'}`}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className={`p-6 space-y-6 max-h-[70vh] overflow-y-auto ${theme === 'dark' ? 'text-slate-300' : 'text-slate-600'}`}>
                <section className="space-y-3">
                  <div className="flex items-center gap-2 text-blue-500">
                    <Layers className="w-4 h-4" />
                    <h4 className="font-bold uppercase tracking-widest text-xs">The Stage vs. Actor Model</h4>
                  </div>
                  <p className="text-sm leading-relaxed">
                    This application uses a dual-input model to visualize differential geometry. Think of it as a theater production:
                  </p>
                  <ul className="space-y-4">
                    <li className={`p-4 rounded-xl border ${theme === 'dark' ? 'bg-slate-800/50 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                      <strong className="text-blue-500 block mb-1">1. The Stage (Coordinate System)</strong>
                      Defines the geometry of space itself. It maps curvilinear coordinates $(u, v, w)$ to Cartesian space $(x, y, z)$. 
                      <br/><span className="text-xs opacity-70 mt-1 block italic">Example: "Spherical", "Cylindrical", or custom like "x=u*cos(v), y=u*sin(v), z=w"</span>
                    </li>
                    <li className={`p-4 rounded-xl border ${theme === 'dark' ? 'bg-slate-800/50 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                      <strong className="text-blue-500 block mb-1">2. The Actor (Object Expression)</strong>
                      Defines the shape of the object living within that space. It is expressed as $w = f(u, v)$.
                      <br/><span className="text-xs opacity-70 mt-1 block italic">Example: "w = sin(u) * cos(v)", "w = 5" (a constant sphere in spherical space)</span>
                    </li>
                  </ul>
                </section>

                <section className="space-y-3">
                  <div className="flex items-center gap-2 text-blue-500">
                    <Sparkles className="w-4 h-4" />
                    <h4 className="font-bold uppercase tracking-widest text-xs">General Relativity Visualization</h4>
                  </div>
                  <p className="text-sm leading-relaxed">
                    By changing the **Stage**, you can see how gravity (curvature) warps objects. For example:
                  </p>
                  <ul className="list-disc list-inside text-sm space-y-1 ml-2">
                    <li>Use the **Schwarzschild** preset to see space-time curvature near a black hole.</li>
                    <li>Observe how the **Metric Tensor** {"$g_{\\mu\\nu}$"} changes as you move through different manifolds.</li>
                    <li>The **3D Coordinate Grid** visually shows the "stretching" and "squeezing" of space throughout the volume.</li>
                  </ul>
                </section>

                <section className="space-y-3">
                  <div className="flex items-center gap-2 text-blue-500">
                    <Settings className="w-4 h-4" />
                    <h4 className="font-bold uppercase tracking-widest text-xs">Configuration & Tools</h4>
                  </div>
                  <ul className="space-y-3 text-sm leading-relaxed">
                    <li className="flex gap-3">
                      <div className="mt-1 bg-blue-500/10 p-1.5 rounded-lg h-fit">
                        <Settings className="w-3.5 h-3.5 text-blue-500" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-200">API Key & Models</p>
                        <p className="opacity-80">Open **Settings** to enter your own Gemini API Key. You can also switch between Pro, Flash, and Flash Lite models for different solving speeds and accuracy.</p>
                      </div>
                    </li>
                    <li className="flex gap-3">
                      <div className="mt-1 bg-blue-500/10 p-1.5 rounded-lg h-fit">
                        <Camera className="w-3.5 h-3.5 text-blue-500" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-200">Image Capture</p>
                        <p className="opacity-80">Click the **Camera Icon** next to the visualization title to download a high-resolution snapshot of your current manifold view.</p>
                      </div>
                    </li>
                  </ul>
                </section>

                <section className="space-y-3">
                  <div className="flex items-center gap-2 text-blue-500">
                    <User className="w-4 h-4" />
                    <h4 className="font-bold uppercase tracking-widest text-xs">Controls</h4>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div className="space-y-1">
                      <p className="font-bold">OrbitControls</p>
                      <p>Left Click: Rotate</p>
                      <p>Right Click: Pan</p>
                      <p>Scroll: Zoom</p>
                    </div>
                    <div className="space-y-1">
                      <p className="font-bold">Parameters</p>
                      <p>Use the sliders to adjust the domain of $u$ and $v$ to see more or less of the manifold.</p>
                    </div>
                  </div>
                </section>
              </div>
              <div className={`p-6 border-t ${theme === 'dark' ? 'border-slate-800 bg-slate-900/50' : 'border-slate-200 bg-slate-50'}`}>
                <button 
                  onClick={() => setIsManualOpen(false)}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow-lg shadow-blue-600/20 transition-all"
                >
                  Got it!
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Settings Modal */}
      <AnimatePresence>
        {isSettingsOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSettingsOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className={`relative w-full max-w-md rounded-2xl shadow-2xl overflow-hidden ${theme === 'dark' ? 'bg-slate-900 border border-slate-800' : 'bg-white border border-slate-200'}`}
            >
              <div className={`flex items-center justify-between px-6 py-4 border-b ${theme === 'dark' ? 'border-slate-800' : 'border-slate-200'}`}>
                <h3 className="font-bold text-lg">Settings</h3>
                <button 
                  onClick={() => setIsSettingsOpen(false)}
                  className={`p-1 rounded-lg transition-colors ${theme === 'dark' ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-600'}`}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 space-y-8">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium flex items-center gap-2">
                      <Settings className="w-4 h-4 text-blue-500" />
                      Gemini API Key
                    </label>
                    <input
                      type="password"
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      placeholder="Enter your API key..."
                      className={`w-full px-4 py-2 rounded-xl border ${theme === 'dark' ? 'bg-slate-800 border-slate-700 placeholder:text-slate-600' : 'bg-slate-50 border-slate-200 placeholder:text-slate-400'} focus:outline-none focus:ring-2 focus:ring-blue-500/50`}
                    />
                    <p className="text-[10px] text-slate-500 italic">If left blank, the default environment key will be used.</p>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-blue-500" />
                      Model Selection
                    </label>
                    <select
                      value={selectedModel}
                      onChange={(e) => setSelectedModel(e.target.value)}
                      className={`w-full px-4 py-2 rounded-xl border ${theme === 'dark' ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200'} focus:outline-none focus:ring-2 focus:ring-blue-500/50`}
                    >
                      <option value="gemini-pro-latest">Gemini Pro Latest</option>
                      <option value="gemini-flash-latest">Gemini Flash Latest</option>
                      <option value="gemini-flash-lite-latest">Gemini Flash Lite Latest</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-slate-800">
                  <div className="space-y-1">
                    <p className="font-medium">Theme Mode</p>
                    <p className={`text-sm ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                      Switch between light and dark mode
                    </p>
                  </div>
                  <button
                    onClick={toggleTheme}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl border transition-all ${
                      theme === 'dark' 
                        ? 'bg-slate-800 border-slate-700 text-slate-100 hover:bg-slate-700' 
                        : 'bg-slate-50 border-slate-200 text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    {theme === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                    <span className="text-sm font-medium capitalize">{theme}</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <main className="max-w-7xl mx-auto px-4 py-8 md:py-12">
        <div className="grid lg:grid-cols-2 gap-12 items-start">
          
          {/* Left Column: Input & Solution */}
          <div className="space-y-8">
            <section>
              <h2 className="text-3xl font-bold mb-2">Manifold Explorer</h2>
              <p className={`${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'} mb-6`}>Interactive 3D visualizer powered by AI solver</p>
              
              <form onSubmit={handleSolve} className="space-y-4">
                <div className="space-y-2">
                  <label className={`text-xs font-bold uppercase tracking-widest ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>The Stage (Coordinate System)</label>
                  <input
                    type="text"
                    value={stageInput}
                    onChange={(e) => setStageInput(e.target.value)}
                    placeholder="e.g., Spherical, Cylindrical, or x=u, y=v, z=w"
                    className={`w-full ${theme === 'dark' ? 'bg-slate-900 border-slate-700 placeholder:text-slate-600' : 'bg-white border-slate-200 placeholder:text-slate-400'} border rounded-2xl px-6 py-4 text-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all shadow-lg`}
                  />
                </div>

                <div className="space-y-2">
                  <label className={`text-xs font-bold uppercase tracking-widest ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>The Actor (Object Expression)</label>
                  <div className="relative group">
                    <input
                      type="text"
                      value={actorInput}
                      onChange={(e) => setActorInput(e.target.value)}
                      placeholder="e.g., w = sin(u) * cos(v)"
                      className={`w-full ${theme === 'dark' ? 'bg-slate-900 border-slate-700 placeholder:text-slate-600' : 'bg-white border-slate-200 placeholder:text-slate-400'} border rounded-2xl px-6 py-4 pr-16 text-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all shadow-lg`}
                    />
                    <button
                      type="submit"
                      disabled={loading || (!stageInput.trim() && !actorInput.trim())}
                      className="absolute right-2 top-2 bottom-2 px-4 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-600 rounded-xl transition-colors flex items-center justify-center shadow-lg shadow-blue-600/20 group"
                    >
                      {loading ? (
                        <div className="flex items-center gap-2">
                          <RefreshCw className="w-5 h-5 animate-spin" />
                          <span className="hidden group-hover:inline text-[10px] font-bold uppercase tracking-tighter">{loadingMessage}</span>
                        </div>
                      ) : (
                        <Sparkles className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                </div>
              </form>

              <div className="mt-4 flex flex-wrap gap-2">
                <span className={`text-xs ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'} uppercase tracking-widest self-center mr-2`}>Presets:</span>
                {[
                  { s: "Spherical", a: "w = 5" },
                  { s: "Cylindrical", a: "w = sin(u)" },
                  { s: "Toroidal", a: "w = 1" },
                  { s: "Schwarzschild", a: "w = 0" }
                ].map((preset) => (
                  <button
                    key={preset.s}
                    onClick={() => {
                      setStageInput(preset.s);
                      setActorInput(preset.a);
                    }}
                    className={`text-xs ${theme === 'dark' ? 'bg-slate-900 border-slate-800 hover:border-slate-600 text-slate-400' : 'bg-white border-slate-200 hover:border-slate-300 text-slate-600'} border px-3 py-1.5 rounded-full transition-colors`}
                  >
                    {preset.s}
                  </button>
                ))}
              </div>
              
              {error && (
                <motion.p 
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4 text-red-400 text-sm flex items-center gap-2"
                >
                  <Info className="w-4 h-4" /> {error}
                </motion.p>
              )}
            </section>

            <AnimatePresence mode="wait">
              {solution && (
                <motion.section
                  key="solution"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className={`${theme === 'dark' ? 'bg-slate-900/50 border-slate-800' : 'bg-white border-slate-200'} border rounded-2xl p-6 shadow-xl`}
                >
                  <div className="flex items-center gap-2 mb-4 text-blue-400">
                    <Sparkles className="w-5 h-5" />
                    <h3 className={`font-semibold uppercase tracking-wider text-xs ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`}>AI Solution</h3>
                  </div>
                  <div className={`prose ${theme === 'dark' ? 'prose-invert' : 'prose-slate'} max-w-none ${theme === 'dark' ? 'prose-p:text-slate-300 prose-headings:text-white' : 'prose-p:text-slate-600 prose-headings:text-slate-900'} prose-strong:text-blue-400`}>
                    <Markdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
                      {solution.explanation}
                    </Markdown>
                  </div>
                </motion.section>
              )}
            </AnimatePresence>
          </div>

          {/* Right Column: 3D Graph & Controls */}
          <div className="lg:sticky lg:top-24">
            <AnimatePresence mode="wait">
              {solution ? (
                <motion.div
                  key="graph"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="space-y-6"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                        <span className={`text-sm font-medium ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'} uppercase tracking-widest`}>Manifold Visualization</span>
                      </div>
                      <button
                        onClick={handleScreenshot}
                        className={`p-1.5 rounded-lg transition-colors ${theme === 'dark' ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-600'}`}
                        title="Take Screenshot"
                      >
                        <Camera className="w-4 h-4" />
                      </button>
                    </div>
                    {solution.metricTensor && (
                      <div className={`text-[10px] ${theme === 'dark' ? 'text-slate-500 bg-slate-800' : 'text-slate-400 bg-slate-100'} font-mono px-2 py-1 rounded flex items-center gap-2`}>
                        <Info className="w-3 h-3" />
                        <Markdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>{`$g_{\\mu\\nu} = ${solution.metricTensor}$`}</Markdown>
                      </div>
                    )}
                  </div>
                  
                  <Graph3D 
                    ref={graphRef}
                    coordinateMapping={solution.coordinateMapping}
                    actorFunction={solution.actorFunction}
                    uRange={uRange} 
                    vRange={vRange} 
                    wRange={wRange}
                    showAxes={showAxes}
                    showGrids={showGrids}
                  />
                  
                  <div className={`space-y-4 ${theme === 'dark' ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-50 border-slate-200'} border p-4 rounded-2xl shadow-inner`}>
                    <h4 className={`text-[10px] font-bold ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'} uppercase tracking-widest flex items-center gap-2`}>
                      <ChevronRight className="w-3 h-3" /> Parameter Controls
                    </h4>

                    {/* Axis & Grid Toggles */}
                    <div className="flex items-center gap-4">
                      <label className={`text-xs ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'} flex items-center gap-2 cursor-pointer`}>
                        <input 
                          type="checkbox" 
                          checked={showAxes} 
                          onChange={(e) => setShowAxes(e.target.checked)}
                          className="w-3.5 h-3.5 rounded border-slate-700 bg-slate-800 text-blue-600 focus:ring-blue-500 focus:ring-offset-slate-900"
                        />
                        Axes
                      </label>
                      <label className={`text-xs ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'} flex items-center gap-2 cursor-pointer`}>
                        <input 
                          type="checkbox" 
                          checked={showGrids} 
                          onChange={(e) => setShowGrids(e.target.checked)}
                          className="w-3.5 h-3.5 rounded border-slate-700 bg-slate-800 text-blue-600 focus:ring-blue-500 focus:ring-offset-slate-900"
                        />
                        Grid
                      </label>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* U Range Sliders */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <label className={`text-[11px] font-bold uppercase tracking-wider ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>U Range</label>
                          <span className="text-blue-400 font-mono text-[11px]">{uRange[0]} : {uRange[1]}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <input 
                              type="range" 
                              min="-20" max="0" step="0.5" 
                              value={uRange[0]} 
                              onChange={(e) => setURange([parseFloat(e.target.value), uRange[1]])}
                              className={`w-full h-1 ${theme === 'dark' ? 'bg-slate-800' : 'bg-slate-200'} rounded-lg appearance-none cursor-pointer accent-blue-500`}
                            />
                          </div>
                          <div className="space-y-1">
                            <input 
                              type="range" 
                              min="0" max="20" step="0.5" 
                              value={uRange[1]} 
                              onChange={(e) => setURange([uRange[0], parseFloat(e.target.value)])}
                              className={`w-full h-1 ${theme === 'dark' ? 'bg-slate-800' : 'bg-slate-200'} rounded-lg appearance-none cursor-pointer accent-blue-500`}
                            />
                          </div>
                        </div>
                      </div>

                      {/* V Range Sliders */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <label className={`text-[11px] font-bold uppercase tracking-wider ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>V Range</label>
                          <span className="text-blue-400 font-mono text-[11px]">{vRange[0]} : {vRange[1]}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <input 
                              type="range" 
                              min="-20" max="0" step="0.5" 
                              value={vRange[0]} 
                              onChange={(e) => setVRange([parseFloat(e.target.value), vRange[1]])}
                              className={`w-full h-1 ${theme === 'dark' ? 'bg-slate-800' : 'bg-slate-200'} rounded-lg appearance-none cursor-pointer accent-blue-500`}
                            />
                          </div>
                          <div className="space-y-1">
                            <input 
                              type="range" 
                              min="0" max="20" step="0.5" 
                              value={vRange[1]} 
                              onChange={(e) => setVRange([vRange[0], parseFloat(e.target.value)])}
                              className={`w-full h-1 ${theme === 'dark' ? 'bg-slate-800' : 'bg-slate-200'} rounded-lg appearance-none cursor-pointer accent-blue-500`}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <div className="h-[500px] bg-slate-900/30 border-2 border-dashed border-slate-800 rounded-2xl flex flex-col items-center justify-center text-slate-600 space-y-4">
                  <Calculator className="w-12 h-12 opacity-20" />
                  <p className="text-sm font-medium">Enter an expression to generate the graph</p>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-20 border-t border-slate-900 py-12">
        <div className="max-w-7xl mx-auto px-4 text-center text-slate-500 text-sm">
          <p>Powered by Gemini 3 Flash & React Three Fiber</p>
        </div>
      </footer>
    </div>
  );
}


