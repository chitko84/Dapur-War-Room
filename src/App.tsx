/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import Webcam from 'react-webcam';
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useDropzone } from 'react-dropzone';
import { 
  ChefHat, 
  Truck, 
  MapPin, 
  Camera, 
  AlertTriangle, 
  Target, 
  Clock, 
  Banknote, 
  Zap, 
  Utensils,
  RefreshCcw,
  Search,
  MessageSquareQuote,
  Maximize2,
  Scan,
  CircleDot
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Assessment } from './types';
import { analyzeKitchen } from './services/geminiService';

// --- Sub-components ---

const ScanHUD = () => (
  <div className="absolute inset-0 pointer-events-none z-20">
    {/* Corner Brackets */}
    <div className="absolute top-4 left-4 w-8 h-8 border-t-2 border-l-2 border-[#D4FF00]"></div>
    <div className="absolute top-4 right-4 w-8 h-8 border-t-2 border-r-2 border-[#D4FF00]"></div>
    <div className="absolute bottom-4 left-4 w-8 h-8 border-b-2 border-l-2 border-[#D4FF00]"></div>
    <div className="absolute bottom-4 right-4 w-8 h-8 border-b-2 border-r-2 border-[#D4FF00]"></div>
    
    {/* Scanning Line */}
    <motion.div 
      initial={{ top: '10%' }}
      animate={{ top: '90%' }}
      transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
      className="absolute left-4 right-4 h-0.5 bg-[#D4FF00] shadow-[0_0_15px_#D4FF00] opacity-50"
    />

    {/* Center Crosshair */}
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center">
      <div className="w-12 h-12 border border-[#D4FF00]/30 rounded-full flex items-center justify-center animate-spin-slow">
        <div className="w-1 h-1 bg-[#D4FF00] rounded-full"></div>
      </div>
      <div className="absolute w-20 h-0.5 bg-[#D4FF00]/10"></div>
      <div className="absolute h-20 w-0.5 bg-[#D4FF00]/10"></div>
    </div>

    {/* Live Telemetry */}
    <div className="absolute bottom-6 left-6 font-mono text-[8px] text-[#D4FF00] space-y-1 uppercase tracking-tighter bg-black/40 p-2 backdrop-blur-sm border border-[#D4FF00]/20">
      <div className="flex items-center gap-2"><CircleDot className="w-2 h-2 animate-pulse" /> neural_link: active</div>
      <div>obj_detection_mode: multimodal_deep_learn</div>
      <div>latency: null_ms</div>
    </div>
  </div>
);

const Header = ({ area }: { area?: string }) => {
  const [time, setTime] = useState(new Date().toLocaleTimeString('en-MY', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }));

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date().toLocaleTimeString('en-MY', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="flex justify-between items-center px-6 py-4 border-b border-[#2A2D24] bg-[#141610] mb-8 sticky top-0 z-50 backdrop-blur-md">
      <div className="flex items-center gap-4">
        <div className="system-badge">VISION: ACTIVE</div>
        <h1 className="text-2xl font-black tracking-widest uppercase italic text-white flex items-center gap-2">
          Dapur War Room <span className="text-[#D4FF00] font-mono font-normal text-sm not-italic ml-1 lowercase hidden sm:inline">v4.0_ULTRASONIC</span>
        </h1>
      </div>
      <div className="text-right font-mono text-[10px] text-[#8A8D7C] leading-none space-y-1">
        <p className="tracking-widest">COORDINATES: 3.1390° N, 101.6869° E</p>
        <p className="tracking-widest">MALAYSIAN_DATA_CENTER_LINK: OK</p>
        <p className="text-[#D4FF00]">{time} MYT</p>
      </div>
    </header>
  );
};
// ... (rest of ticker and badges same) ...

const Ticker = () => (
  <div className="bg-[#D4FF00] h-8 flex items-center overflow-hidden whitespace-nowrap fixed bottom-0 left-0 right-0 z-50">
    <div className="animate-ticker flex gap-12 text-black font-mono text-[10px] font-bold uppercase py-2">
      <span>STATUS: HUNGRY</span>
      <span>///</span>
      <span>FUEL_RESERVES: LOW</span>
      <span>///</span>
      <span>MALAYSIA_DELIVERY_TRAFFIC: HIGH</span>
      <span>///</span>
      <span>INGREDIENT_CONFIDENCE: 98.4%</span>
      <span>///</span>
      <span>ECONOMY_MODE: ENABLED</span>
      <span>///</span>
      <span>STATUS: HUNGRY</span>
      {/* Duplicate for seamless loop */}
      <span>///</span>
      <span>FUEL_RESERVES: LOW</span>
      <span>///</span>
      <span>MALAYSIA_DELIVERY_TRAFFIC: HIGH</span>
      <span>///</span>
      <span>INGREDIENT_CONFIDENCE: 98.4%</span>
      <span>///</span>
      <span>ECONOMY_MODE: ENABLED</span>
    </div>
  </div>
);

const IngredientBadge: React.FC<{ name: string; type: string }> = ({ name, type }) => {
  return (
    <div className="border-l-2 border-[#D4FF00] pl-3 py-1 bg-white/5">
      <p className="text-[10px] text-[#8A8D7C] uppercase font-mono">{type}</p>
      <p className="text-sm font-bold text-white">{name}</p>
      <div className="w-full bg-[#1A1C14] h-1 mt-1">
        <div className="bg-[#D4FF00] h-full" style={{ width: `${Math.random() * 40 + 60}%` }}></div>
      </div>
    </div>
  );
};

// --- Main App Component ---

export default function App() {
  const [image, setImage] = useState<string | null>(null);
  const [location, setLocation] = useState('Bangsar, KL');
  const [preferences, setPreferences] = useState('');
  const [laziness, setLaziness] = useState(5);
  const [isHujungBulan, setIsHujungBulan] = useState(false);
  const [loading, setLoading] = useState(false);
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [visionMode, setVisionMode] = useState<'camera' | 'upload'>('camera');
  const [coords, setCoords] = useState<{ lat: number, lng: number } | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);
  
  const webcamRef = useRef<Webcam>(null);

  const handleGeolocate = () => {
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGeoLoading(false);
      },
      (err) => {
        console.error(err);
        setGeoLoading(false);
      }
    );
  };

  const capture = useCallback(() => {
    const imageSrc = webcamRef.current?.getScreenshot();
    if (imageSrc) {
      setImage(imageSrc);
      setVisionMode('upload'); // Preview mode
    }
  }, [webcamRef]);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    const reader = new FileReader();
    reader.onload = () => {
      setImage(reader.result as string);
      setVisionMode('upload');
    };
    reader.readAsDataURL(file);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ 
    onDrop, 
    accept: { 'image/*': ['.jpeg', '.jpg', '.png', '.webp'] },
    multiple: false 
  } as any);

  const handleAnalyze = async () => {
    let finalImage = image;
    if (visionMode === 'camera') {
      finalImage = webcamRef.current?.getScreenshot() || null;
    }
    
    if (!finalImage) return;
    
    setLoading(true);
    setError(null);
    const combinedPrefs = `${preferences}. user_laziness_index: ${laziness}/10, budget_stress_high: ${isHujungBulan}`;
    try {
      const result = await analyzeKitchen(finalImage, location, combinedPrefs, coords || undefined);
      setAssessment(result);
    } catch (err) {
      setError(`Analysis failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setAssessment(null);
    setError(null);
    setImage(null);
    setVisionMode('camera');
  };

  return (
    <div className="min-h-screen bg-[#0F110C] text-[#E0E2D9] font-sans pb-20 selection:bg-[#D4FF00] selection:text-black">
      <Header area={assessment?.location.user_area || location} />

      <main className="max-w-[1200px] mx-auto px-6">
        <AnimatePresence mode="wait">
          {!assessment ? (
            <motion.div 
              key="setup"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid gap-px bg-[#2A2D24] border border-[#2A2D24]"
            >
              <div className="bg-[#0F110C] p-8 space-y-8">
                <div className="grid md:grid-cols-2 gap-12">
                  <div className="space-y-6">
                    <section>
                      <div className="flex justify-between items-center mb-4">
                        <h2 className="text-[#D4FF00] font-mono text-[10px] uppercase tracking-widest flex items-center gap-2">
                          <span className="w-2 h-2 bg-[#D4FF00] rounded-full animate-pulse"></span> Mission Parameters
                        </h2>
                        <button 
                          onClick={handleGeolocate}
                          className="text-[10px] uppercase font-mono text-[#8A8D7C] hover:text-[#D4FF00] flex items-center gap-1 transition-colors"
                        >
                          <MapPin className={`w-3 h-3 ${geoLoading ? 'animate-bounce' : ''}`} /> 
                          {coords ? `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}` : "Detect Coordinates"}
                        </button>
                      </div>
                      <div className="space-y-4">
                        <div>
                          <label className="mono-dim mb-2 block tracking-widest">Location.Coordinates</label>
                          <input 
                            type="text" 
                            value={location}
                            onChange={(e) => setLocation(e.target.value)}
                            placeholder="e.g. 6.12, 100.37 (Alor Setar)"
                            className="w-full bg-[#141610] border border-[#2A2D24] px-4 py-3 text-white focus:border-[#D4FF00] outline-none font-mono"
                          />
                        </div>
                        <div>
                          <label className="mono-dim mb-2 block tracking-widest">Preference.Override</label>
                          <textarea 
                            value={preferences}
                            onChange={(e) => setPreferences(e.target.value)}
                            placeholder="e.g. low-carb, fast, spicy..."
                            className="w-full bg-[#141610] border border-[#2A2D24] px-4 py-3 text-white focus:border-[#D4FF00] outline-none font-mono h-24 resize-none"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="mono-dim mb-2 block tracking-widest">Laziness.Index [{laziness}]</label>
                            <input 
                              type="range" min="1" max="10" 
                              value={laziness}
                              onChange={(e) => setLaziness(parseInt(e.target.value))}
                              className="w-full accent-[#D4FF00]" 
                            />
                          </div>
                          <div>
                            <label className="mono-dim mb-2 block tracking-widest text-xs uppercase">Hujung Bulan?</label>
                            <button 
                              onClick={() => setIsHujungBulan(!isHujungBulan)}
                              className={`w-full py-2 border font-mono text-[10px] uppercase transition-colors ${isHujungBulan ? 'bg-red-600 border-red-600 text-white' : 'border-[#2A2D24] text-[#8A8D7C]'}`}
                            >
                              {isHujungBulan ? 'Budget_Lock: ON' : 'Budget_Lock: OFF'}
                            </button>
                          </div>
                        </div>
                      </div>
                    </section>
                  </div>

                  <div className="space-y-6">
                    <section>
                      <div className="flex justify-between items-center mb-4">
                        <h2 className="text-[#D4FF00] font-mono text-[10px] uppercase tracking-widest flex items-center gap-2">
                          <span className="w-2 h-2 bg-[#D4FF00] rounded-full"></span> visual_intelligence_feed
                        </h2>
                        <div className="flex gap-2">
                           <button 
                            onClick={() => setVisionMode('camera')}
                            className={`p-1.5 border ${visionMode === 'camera' ? 'bg-[#D4FF00] text-black border-[#D4FF00]' : 'text-[#8A8D7C] border-[#2A2D24]'}`}
                           >
                            <Scan className="w-3 h-3" />
                           </button>
                           <button 
                            onClick={() => setVisionMode('upload')}
                            className={`p-1.5 border ${visionMode === 'upload' ? 'bg-[#D4FF00] text-black border-[#D4FF00]' : 'text-[#8A8D7C] border-[#2A2D24]'}`}
                           >
                            <Camera className="w-3 h-3" />
                           </button>
                        </div>
                      </div>

                      <div className="relative aspect-video border border-[#2A2D24] bg-[#141610] overflow-hidden group">
                        {visionMode === 'camera' ? (
                          <>
                            <Webcam
                              audio={false}
                              ref={webcamRef as any}
                              screenshotFormat="image/jpeg"
                              className="w-full h-full object-cover grayscale brightness-125 contrast-125"
                              videoConstraints={{ 
                                facingMode: "environment",
                                width: 1280,
                                height: 720
                              }}
                              {...({
                                disablePictureInPicture: true,
                                forceScreenshotSourceSize: true,
                                imageSmoothing: true,
                                mirrored: false,
                                onUserMedia: () => {},
                                onUserMediaError: () => {},
                                screenshotQuality: 0.7
                              } as any)}
                            />
                            <ScanHUD />
                            <div className="absolute top-2 left-2 z-30 px-2 py-0.5 bg-red-600 text-white font-mono text-[8px] animate-pulse">LIVE_STREAM</div>
                          </>
                        ) : (
                          <div {...getRootProps()} className="w-full h-full cursor-pointer">
                            <input {...getInputProps()} />
                            {image ? (
                              <div className="w-full h-full relative">
                                <img src={image} alt="Preview" className="w-full h-full object-cover" />
                                <div className="absolute inset-0 bg-[#D4FF00]/10 pointer-events-none" />
                                <div className="absolute top-2 left-2 z-30 px-2 py-0.5 bg-[#D4FF00] text-black font-mono text-[8px]">FREEZE_FRAME</div>
                              </div>
                            ) : (
                              <div className="w-full h-full flex flex-col items-center justify-center text-[#8A8D7C]">
                                <Camera className="w-10 h-10 mb-4 opacity-20" />
                                <p className="font-mono text-[10px] tracking-widest uppercase">Drop or click to upload</p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </section>
                  </div>
                </div>

                <div className="pt-8 border-t border-[#2A2D24]">
                  <button
                    disabled={(!image && visionMode === 'upload') || loading}
                    onClick={handleAnalyze}
                    className={`w-full py-5 font-black uppercase tracking-widest text-lg italic transition-all relative overflow-hidden ${
                      (!image && visionMode === 'upload') || loading 
                        ? 'bg-[#141610] text-[#2A2D24] cursor-not-allowed border border-[#2A2D24]' 
                        : 'bg-[#D4FF00] text-black hover:bg-white active:scale-[0.99] shadow-[0_4px_15px_rgba(212,255,0,0.2)]'
                    }`}
                  >
                    {loading ? "ANALYIZING_NEURAL_SAMPLES..." : "INITIATE SCAN & DECIDE"}
                  </button>
                </div>
              </div>

              {error && (
                <div className="bg-[#141610] border-t border-[#2A2D24] p-4 flex items-center gap-3 text-red-500 font-mono text-xs uppercase">
                  <AlertTriangle className="w-4 h-4" /> {error}
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div 
              key="results"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-12 gap-px bg-[#2A2D24] border border-[#2A2D24]"
            >
              {/* LEFT COLUMN: Intel */}
              <div className="col-span-12 lg:col-span-3 bg-[#0F110C] p-6 flex flex-col gap-8">
                <section>
                  <h2 className="text-[#D4FF00] font-mono text-[10px] uppercase tracking-widest mb-6 flex items-center gap-2">
                    <span className="w-2 h-2 bg-[#D4FF00] rounded-full"></span> Intel: Scan results
                  </h2>
                  <div className="space-y-4">
                    {Object.entries(assessment.identified_ingredients).map(([category, items]) => (
                      (items as any[]).map((item: any, idx: number) => (
                        <IngredientBadge key={`${category}-${idx}`} name={item.name} type={category} />
                      ))
                    ))}
                  </div>
                </section>
                
                <section className="mt-auto">
                  <div className="bg-[#141610] p-4 border border-[#2A2D24]">
                    <p className="text-[10px] text-[#D4FF00] font-mono uppercase mb-3 tracking-widest">Pantry Assumption</p>
                    <ul className="text-[11px] space-y-2 text-[#8A8D7C] font-mono">
                      {assessment.assumed_staples.map((staple, i) => (
                        <li key={i} className="flex gap-2">
                          <span className="text-[#D4FF00]">+</span> {staple.name}
                        </li>
                      ))}
                    </ul>
                  </div>
                </section>
              </div>

              {/* CENTER COLUMN: Duel + Verdict */}
              <div className="col-span-12 lg:col-span-6 bg-[#0F110C] flex flex-col min-h-[600px] border-x border-[#2A2D24]">
                <div className="flex-1 p-4 grid grid-cols-1 sm:grid-cols-3 gap-px bg-[#2A2D24]">
                  
                  {/* COOK CARD */}
                  <div className="bg-[#0F110C] p-4 flex flex-col relative group">
                    <div className="absolute top-0 right-0 bg-[#D4FF00] text-black text-[9px] font-bold px-2 py-1 uppercase font-mono">Option 01</div>
                    <h3 className="text-sm font-black text-[#D4FF00] mb-2 italic uppercase">COOK: {assessment.cook_options[0].dish_name}</h3>
                    <p className="text-[10px] text-[#8A8D7C] leading-relaxed mb-4 font-medium h-16 overflow-hidden">
                      {assessment.cook_options[0].short_reasoning}
                    </p>
                    <div className="grid grid-cols-2 gap-px bg-[#2A2D24] mt-auto border border-[#2A2D24]">
                      <div className="bg-[#141610] p-2 font-mono text-[8px] uppercase">
                        <span className="text-[#8A8D7C] block mb-1">Time</span>
                        <span className="text-white">{assessment.cook_options[0].estimated_total_time_minutes}M</span>
                      </div>
                      <div className="bg-[#141610] p-2 font-mono text-[8px] uppercase">
                        <span className="text-[#8A8D7C] block mb-1">Cost</span>
                        <span className="text-white">RM{assessment.cook_options[0].estimated_incremental_cost_myr.toFixed(2)}</span>
                      </div>
                      <div className="bg-[#141610] p-2 font-mono text-[8px] uppercase">
                        <span className="text-[#8A8D7C] block mb-1">Cleanup</span>
                        <span className="text-red-400">{assessment.cook_options[0].cleanup_effort_score}/10</span>
                      </div>
                      <div className="bg-[#141610] p-2 font-mono text-[8px] uppercase">
                        <span className="text-[#8A8D7C] block mb-1">Kampung</span>
                        <span className="text-white">{assessment.cook_options[0].kampung_factor}/10</span>
                      </div>
                    </div>
                  </div>

                  {/* ORDER CARD */}
                  <div className="bg-[#0F110C] p-4 flex flex-col relative group opacity-60 hover:opacity-100 transition-opacity">
                    <div className="absolute top-0 right-0 bg-[#8A8D7C] text-black text-[9px] font-bold px-2 py-1 uppercase font-mono">Option 02</div>
                    <h3 className="text-sm font-black text-white mb-2 italic uppercase">ORDER: {assessment.order_options[0].comparable_dish_name}</h3>
                    <p className="text-[10px] text-[#8A8D7C] leading-relaxed mb-4 font-medium italic h-16 overflow-hidden">
                      {assessment.order_options[0].sample_vendor_style_description}
                    </p>
                    <div className="grid grid-cols-2 gap-px bg-[#2A2D24] mt-auto border border-[#2A2D24]">
                      <div className="bg-[#141610] p-2 font-mono text-[8px] uppercase">
                         <span className="text-[#8A8D7C] block mb-1">Logistics</span>
                         <span className="text-white">{assessment.order_options[0].estimated_delivery_time_minutes}M</span>
                      </div>
                      <div className="bg-[#141610] p-2 font-mono text-[8px] uppercase">
                         <span className="text-[#8A8D7C] block mb-1">Fee</span>
                         <span className="text-white">RM{assessment.order_options[0].estimated_total_cost_myr.toFixed(2)}</span>
                      </div>
                      <div className="bg-[#141610] p-2 font-mono text-[8px] uppercase">
                         <span className="text-[#8A8D7C] block mb-1">Conv</span>
                         <span className="text-white">{assessment.order_options[0].convenience_score}/10</span>
                      </div>
                      <div className="bg-[#141610] p-2 font-mono text-[8px] uppercase">
                         <span className="text-[#8A8D7C] block mb-1">XP</span>
                         <span className="text-white">{assessment.order_options[0].kampung_factor}/10</span>
                      </div>
                    </div>
                  </div>

                  {/* SUPPLY RUN CARD */}
                  <div className="bg-[#0F110C] p-4 flex flex-col relative group border border-[#D4FF00]/20 bg-[#D4FF00]/5">
                    <div className="absolute top-0 right-0 bg-[#D4FF00] text-black text-[9px] font-bold px-2 py-1 uppercase font-mono">Option 03</div>
                    <h3 className="text-sm font-black text-[#D4FF00] mb-2 italic uppercase">SUPPLY: {assessment.supply_run_options[0]?.store_name || "Nearby Store"}</h3>
                    <p className="text-[10px] text-white leading-relaxed mb-4 font-medium h-16 overflow-hidden">
                      Buy: {assessment.supply_run_options[0]?.suggested_items_to_buy.join(', ')}
                    </p>
                    <div className="grid grid-cols-2 gap-px bg-[#2A2D24] mt-auto border border-[#2A2D24]">
                      <div className="bg-[#141610] p-2 font-mono text-[8px] uppercase">
                         <span className="text-[#8A8D7C] block mb-1">Distance</span>
                         <span className="text-white">{assessment.supply_run_options[0]?.distance_km} KM</span>
                      </div>
                      <div className="bg-[#141610] p-2 font-mono text-[8px] uppercase">
                         <span className="text-[#8A8D7C] block mb-1">Cost</span>
                         <span className="text-white">RM{assessment.supply_run_options[0]?.estimated_basket_cost_myr.toFixed(2)}</span>
                      </div>
                      <div className="bg-[#141610] p-2 font-mono text-[8px] uppercase col-span-2">
                         <span className="text-[#8A8D7C] block mb-1">Tactical Play</span>
                         <div className="text-white leading-tight normal-case font-mono">{assessment.supply_run_options[0]?.short_reasoning}</div>
                      </div>
                    </div>
                  </div>

                </div>

                <div className="h-48 bg-[#D4FF00] flex flex-col justify-center px-8 relative overflow-hidden group">
                  <div className="absolute top-2 left-4 text-black font-mono text-[10px] font-bold opacity-30">VERDICT_LOGIC: PRACTICALITY_MAX</div>
                  <h2 className="text-5xl font-black text-black leading-none uppercase italic mb-2 tracking-tighter group-hover:scale-105 transition-transform origin-left">
                    {assessment.scoreboard.winner === 'COOK' ? 'COOK IT, BOSS.' : assessment.scoreboard.winner === 'ORDER' ? 'ORDER IT, BOSS.' : 'RE-SUPPLY, BOSS.'}
                  </h2>
                  <p className="text-black text-sm font-bold uppercase tracking-tight max-w-md">
                    {assessment.final_verdict.headline}
                  </p>
                </div>
              </div>

              {/* RIGHT COLUMN: Matrix */}
              <div className="col-span-12 lg:col-span-3 bg-[#0F110C] flex flex-col border-l border-[#2A2D24]">
                <div className="p-6 flex-1 space-y-8">
                   <h2 className="text-[#D4FF00] font-mono text-[10px] uppercase tracking-widest">v4 Intelligence Matrix</h2>
                   
                   <div className="grid grid-cols-2 gap-4 pb-4 border-b border-[#2A2D24]">
                      <div className="bg-[#141610] p-3 border border-[#2A2D24]">
                        <p className="text-[8px] text-[#8A8D7C] uppercase mb-1">L-Index</p>
                        <p className="text-sm font-black text-white">{assessment.v4_intelligence?.laziness_index}/10</p>
                      </div>
                      <div className="bg-[#141610] p-3 border border-[#2A2D24]">
                        <p className="text-[8px] text-[#8A8D7C] uppercase mb-1">Weather</p>
                        <p className={`text-sm font-black uppercase ${assessment.v4_intelligence?.weather_severity && assessment.v4_intelligence.weather_severity > 5 ? 'text-orange-500' : 'text-blue-400'}`}>
                          {assessment.v4_intelligence?.weather_severity && assessment.v4_intelligence.weather_severity > 5 ? 'SEVERE' : 'OPTIMAL'}
                        </p>
                      </div>
                   </div>

                   <div className="space-y-6 pt-4">
                     <div className="flex flex-col gap-3">
                        <div className="flex justify-between text-[10px] items-center">
                          <span className="uppercase font-bold tracking-widest text-[#8A8D7C]">Mak Proud Score</span>
                          <span className="text-[#D4FF00] font-mono">{assessment.v4_intelligence?.mak_proud_score}%</span>
                        </div>
                        <div className="h-1.5 w-full bg-[#1A1C14] overflow-hidden rounded-full">
                          <div className="h-full bg-gradient-to-r from-red-500 via-[#D4FF00] to-green-500" style={{ width: `${assessment.v4_intelligence?.mak_proud_score}%` }}></div>
                        </div>
                     </div>

                     <div className="flex flex-col gap-3">
                        <div className="flex justify-between text-[10px] items-center">
                          <span className="uppercase font-bold tracking-widest text-[#8A8D7C]">Budget Stress</span>
                          <span className={`${assessment.v4_intelligence?.hujung_bulan_status ? 'text-red-500' : 'text-[#D4FF00]'} font-mono uppercase text-[9px]`}>
                            {assessment.v4_intelligence?.hujung_bulan_status ? 'CRITICAL_LIMIT' : 'NOMINAL'}
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-[#1A1C14]">
                          <div className={`h-full ${assessment.v4_intelligence?.hujung_bulan_status ? 'bg-red-500' : 'bg-[#D4FF00]'}`} style={{ width: assessment.v4_intelligence?.hujung_bulan_status ? '95%' : '20%' }}></div>
                        </div>
                     </div>
                   </div>

                   <div className="pt-6 border-t border-[#2A2D24]">
                     <h3 className="text-[9px] font-bold text-[#8A8D7C] uppercase mb-4 tracking-tighter">Combat Logic Matrix</h3>
                     <div className="space-y-3">
                       <div className="flex justify-between text-[10px]">
                          <span className="text-[#8A8D7C]">Cost Savings</span>
                          <span className="text-[#D4FF00] font-mono">RM {(assessment.scoreboard.best_order_option.total_cost_myr - assessment.scoreboard.best_cook_option.total_cost_myr).toFixed(2)}</span>
                       </div>
                       <div className="flex justify-between text-[10px]">
                          <span className="text-[#8A8D7C]">Time Delta</span>
                          <span className="text-white font-mono">{Math.abs(assessment.scoreboard.best_order_option.total_time_minutes - assessment.scoreboard.best_cook_option.total_time_minutes)}M</span>
                       </div>
                     </div>
                   </div>
                </div>

                <div className="p-6 bg-[#141610] border-t border-[#2A2D24]">
                  <p className="text-[10px] text-[#8A8D7C] font-mono uppercase mb-3">Analyst Sign-off</p>
                  <p className="text-sm italic leading-relaxed text-white font-mono opacity-80">
                    "{assessment.final_verdict.malaysian_style_signoff}"
                  </p>
                  <button 
                    onClick={reset}
                    className="mt-6 flex items-center gap-2 text-[10px] font-black text-[#D4FF00] uppercase tracking-widest hover:text-white transition-colors"
                  >
                    <RefreshCcw className="w-3 h-3" /> New Mission Scan
                  </button>
                </div>
              </div>

            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <Ticker />
    </div>
  );
}
