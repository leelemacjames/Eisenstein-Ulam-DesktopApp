import React, { useState, useEffect, useRef, useCallback } from 'react';

const sieveOfEratosthenes = (n) => {
  if (n < 2) return new Set();
  const limit = Math.min(n, 1000000);
  const isPrime = new Array(limit + 1).fill(true);
  isPrime[0] = isPrime[1] = false;
  for (let p = 2; p * p <= limit; p++) {
    if (isPrime[p]) {
      for (let i = p * p; i <= limit; i += p)
        isPrime[i] = false;
    }
  }
  const primes = new Set();
  for (let p = 2; p <= limit; p++) {
    if (isPrime[p]) primes.add(p);
  }
  return primes;
};

const EisensteinSpiral = () => {
  const [start, setStart] = useState(1);
  const [end, setEnd] = useState(15000);
  const [zoom, setZoom] = useState(1);
  const [dotSize, setDotSize] = useState(2);
  const [showNumbers, setShowNumbers] = useState(false);
  const [onlyEisenstein, setOnlyEisenstein] = useState(false);
  const [onlyNonEisenstein, setOnlyNonEisenstein] = useState(false);
  const [selectedNumber, setSelectedNumber] = useState(null);
  const [primesSet, setPrimesSet] = useState(new Set());
  const [isLoading, setIsLoading] = useState(false);
  
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const mousePos = useRef({ x: 0, y: 0 });
  const isDragging = useRef(false);
  const offset = useRef({ x: 0, y: 0 });
  const SPACING_FACTOR = 10;

  useEffect(() => {
    setIsLoading(true);
    const timer = setTimeout(() => {
      const newPrimes = sieveOfEratosthenes(end);
      setPrimesSet(newPrimes);
      if (selectedNumber && selectedNumber > end) {
        setSelectedNumber(null);
      }
      setIsLoading(false);
    }, 100);
    return () => clearTimeout(timer);
  }, [end, selectedNumber]);

  const isEisensteinPrime = useCallback((n) => {
    if (!primesSet.has(n)) return false;
    if (n === 3) return true;
    return n % 3 === 2;
  }, [primesSet]);

  const getCoords = useCallback((N, start) => {
    if (N < start) return { x: 0, y: 0, isValid: false };
    const k = N - start + 1;
    if (k === 1) return { x: 0, y: 0, isValid: true };

    let x = 0, y = 0;
    let number = 1;
    let steps_to_turn = 1;
    let d = 0;
    let steps_taken = 0;
    
    while (number < k) {
      const num_steps = steps_to_turn;
      for (let i = 0; i < num_steps && number < k; i++) {
        switch (d % 6) {
          case 0: x += 1; break;
          case 1: y += 1; break;
          case 2: x -= 1; y += 1; break;
          case 3: x -= 1; break;
          case 4: y -= 1; break;
          case 5: x += 1; y -= 1; break;
          default: break;
        }
        number++;
      }
      
      if (number === k) break;
      d++;
      steps_taken++;
      if (steps_taken % 2 === 0) {
        steps_to_turn++;
      }
    }
    
    const SCALE_FACTOR = Math.sqrt(3) / 2;
    const px = x * 1.0 + y * 0.5;
    const py = y * SCALE_FACTOR;

    return { x: px, y: py, isValid: true };
  }, []);

  const drawSpiral = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    const halfWidth = width / 2;
    const halfHeight = height / 2;

    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.translate(halfWidth + offset.current.x, halfHeight + offset.current.y);
    ctx.scale(zoom, zoom);

    for (let n = start; n <= end; n++) {
      const is_prime = primesSet.has(n);
      const { x: coordsX, y: coordsY, isValid } = getCoords(n, start);
      if (!isValid) continue;

      const drawX = coordsX * SPACING_FACTOR;
      const drawY = coordsY * SPACING_FACTOR;
      
      let color = '#AAAAAA';
      let radius = dotSize;
      let isEisenstein = false;

      if (is_prime) {
        isEisenstein = isEisensteinPrime(n);
        if (isEisenstein) {
          if (n === 3) color = '#FFD700';
          else if (n % 12 === 5) color = '#1E90FF';
          else if (n % 12 === 11) color = '#00CED1';
        } else {
          if (n % 12 === 1) color = '#8B0000';
          else if (n % 12 === 7) color = '#FF69B4';
        }
      }
        
      const showThisDot = (
        !is_prime ||
        (!onlyEisenstein && !onlyNonEisenstein) ||
        (onlyEisenstein && isEisenstein) ||
        (onlyNonEisenstein && !isEisenstein)
      );
      
      if (n === start) {
        color = '#FFD700';
        radius = dotSize + 0.5;
      }

      if (showThisDot || n === start) {
        ctx.beginPath();
        ctx.arc(drawX, drawY, radius, 0, 2 * Math.PI);
        ctx.fillStyle = color;
        ctx.fill();
        
        if (n === start) {
          ctx.beginPath();
          ctx.arc(drawX, drawY, radius + 3, 0, 2 * Math.PI);
          ctx.strokeStyle = '#FF4500';
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }

        if (selectedNumber === n) {
          ctx.strokeStyle = '#FF00FF';
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }

        if (showNumbers && zoom > 2) {
          ctx.fillStyle = '#000000';
          ctx.font = '8px Arial';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(n.toString(), drawX, drawY - 10 / zoom);
        }
      }
    }
    ctx.restore();
  }, [end, zoom, dotSize, showNumbers, onlyEisenstein, onlyNonEisenstein, selectedNumber, start, primesSet, getCoords, isEisensteinPrime]);

  useEffect(() => {
    drawSpiral();
  }, [drawSpiral, primesSet, start]);

  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (canvas && container) {
      canvas.width = container.clientWidth;
      canvas.height = container.clientHeight;
      drawSpiral();
    }
  }, [drawSpiral]);

  useEffect(() => {
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    return () => window.removeEventListener('resize', resizeCanvas);
  }, [resizeCanvas]);

  const handleMouseDown = (e) => {
    if (e.button === 0) {
      isDragging.current = true;
      mousePos.current = { x: e.clientX, y: e.clientY };
      e.preventDefault();
    }
  };

  const handleMouseMove = (e) => {
    if (!isDragging.current) return;
    const dx = e.clientX - mousePos.current.x;
    const dy = e.clientY - mousePos.current.y;
    offset.current = {
      x: offset.current.x + dx,
      y: offset.current.y + dy,
    };
    mousePos.current = { x: e.clientX, y: e.clientY };
    drawSpiral();
  };

  const handleMouseUp = () => {
    isDragging.current = false;
  };

  const handleWheel = (e) => {
    e.preventDefault();
    const newZoom = zoom * (e.deltaY < 0 ? 1.1 : 0.9);
    setZoom(Math.max(0.1, Math.min(10, newZoom)));
  };
    
  const resetView = () => {
    setZoom(1);
    offset.current = { x: 0, y: 0 };
    setStart(1);
    setSelectedNumber(null);
    drawSpiral();
  };

  const handleCanvasClick = (e) => {
    const canvas = canvasRef.current;
    if (!canvas || isDragging.current) return;

    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;
    const width = canvas.width;
    const height = canvas.height;
    const halfWidth = width / 2;
    const halfHeight = height / 2;

    let closestNumber = null;
    let minDistanceSq = Infinity;
    const maxClickDistance = 15;

    for (let n = start; n <= end; n++) {
      if (primesSet.has(n) || n === start) {
        const { x: coordsX, y: coordsY, isValid } = getCoords(n, start);
        if (!isValid) continue;
        
        const drawX = coordsX * SPACING_FACTOR;
        const drawY = coordsY * SPACING_FACTOR;
        const transformedX = halfWidth + offset.current.x + drawX * zoom;
        const transformedY = halfHeight + offset.current.y + drawY * zoom;

        const dx = transformedX - clickX;
        const dy = transformedY - clickY;
        const distSq = dx * dx + dy * dy;

        if (distSq < minDistanceSq && distSq < maxClickDistance * maxClickDistance) {
          minDistanceSq = distSq;
          closestNumber = n;
        }
      }
    }

    if (closestNumber === selectedNumber) {
      setSelectedNumber(null);
    } else if (closestNumber !== null) {
      setSelectedNumber(closestNumber);
    }
  };

  const getSelectedInfo = () => {
    if (!selectedNumber) return null;

    const n = selectedNumber;
    const isPrime = primesSet.has(n);
    const isEPrime = isEisensteinPrime(n);

    let classification = "Composite";
    let colorTag = '#AAAAAA';

    if (isPrime) {
      if (isEPrime) {
        classification = "Eisenstein Prime";
        if (n === 3) {
          classification = "Ramified (p=3)";
          colorTag = '#FFD700';
        } else if (n % 12 === 5) {
          classification += " (p ≡ 5 mod 12)";
          colorTag = '#1E90FF';
        } else if (n % 12 === 11) {
          classification += " (p ≡ 11 mod 12)";
          colorTag = '#00CED1';
        }
      } else {
        classification = "Rational Prime";
        if (n % 12 === 1) {
          classification += " (p ≡ 1 mod 12)";
          colorTag = '#8B0000';
        } else if (n % 12 === 7) {
          classification += " (p ≡ 7 mod 12)";
          colorTag = '#FF69B4';
        }
      }
    }
    
    if (n === start) {
      classification = "ORIGIN";
      colorTag = '#FFD700';
    }

    return (
      <div className="p-3 bg-white/95 backdrop-blur border border-gray-300 rounded-lg shadow-lg text-xs">
        <div className="flex justify-between items-center mb-2">
          <h3 className="text-lg font-bold" style={{color: colorTag}}>N = {n}</h3>
          <button onClick={() => setSelectedNumber(null)} className="text-gray-400 hover:text-gray-600">✕</button>
        </div>
        <div className="space-y-1">
          <p><span className="font-semibold">Type:</span> {classification}</p>
          <p><span className="font-semibold">Prime:</span> {isPrime ? 'Yes' : 'No'}</p>
          <p><span className="font-semibold">mod 3:</span> {n % 3} | <span className="font-semibold">mod 12:</span> {n % 12}</p>
        </div>
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', width: '100vw', overflow: 'hidden', backgroundColor: '#1a1a1a', color: 'white', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      {/* Top Bar */}
      <div style={{ backgroundColor: '#2d2d2d', borderBottom: '1px solid #444', padding: '8px 16px', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
          <h1 style={{ fontSize: '18px', fontWeight: 'bold', color: '#60a5fa', margin: 0 }}>Eisenstein-Ulam Spiral</h1>
          
          {/* Controls Row */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <label style={{ fontSize: '11px', color: '#999' }}>Origin:</label>
              <input
                type="number"
                value={start}
                onChange={(e) => setStart(Math.max(1, Math.min(end, Number(e.target.value))))}
                style={{ width: '70px', padding: '4px 6px', backgroundColor: '#3d3d3d', border: '1px solid #555', borderRadius: '4px', color: 'white', fontSize: '12px' }}
              />
            </div>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <label style={{ fontSize: '11px', color: '#999' }}>Max:</label>
              <input
                type="number"
                value={end}
                onChange={(e) => setEnd(Math.max(start, Math.min(100000, Number(e.target.value))))}
                style={{ width: '80px', padding: '4px 6px', backgroundColor: '#3d3d3d', border: '1px solid #555', borderRadius: '4px', color: 'white', fontSize: '12px' }}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <label style={{ fontSize: '11px', color: '#999' }}>Size:</label>
              <input
                type="range"
                value={dotSize}
                onChange={(e) => setDotSize(Number(e.target.value))}
                min="1"
                max="5"
                step="0.1"
                style={{ width: '70px' }}
              />
              <span style={{ fontSize: '11px', color: '#999', width: '30px' }}>{dotSize.toFixed(1)}</span>
            </div>

            <div style={{ display: 'flex', gap: '4px' }}>
              <button
                onClick={() => setShowNumbers(!showNumbers)}
                style={{ padding: '4px 8px', fontSize: '11px', borderRadius: '4px', border: 'none', backgroundColor: showNumbers ? '#2563eb' : '#3d3d3d', color: 'white', cursor: 'pointer' }}
                title="Show numbers (zoom > 2)"
              >
                #
              </button>
              <button
                onClick={() => {
                  setOnlyEisenstein(!onlyEisenstein);
                  if (!onlyEisenstein) setOnlyNonEisenstein(false);
                }}
                style={{ padding: '4px 8px', fontSize: '11px', borderRadius: '4px', border: 'none', backgroundColor: onlyEisenstein ? '#2563eb' : '#3d3d3d', color: 'white', cursor: 'pointer' }}
                title="Only Eisenstein (p ≡ 2 mod 3)"
              >
                E
              </button>
              <button
                onClick={() => {
                  setOnlyNonEisenstein(!onlyNonEisenstein);
                  if (!onlyNonEisenstein) setOnlyEisenstein(false);
                }}
                style={{ padding: '4px 8px', fontSize: '11px', borderRadius: '4px', border: 'none', backgroundColor: onlyNonEisenstein ? '#dc2626' : '#3d3d3d', color: 'white', cursor: 'pointer' }}
                title="Only Rational (p ≡ 1 mod 3)"
              >
                R
              </button>
            </div>

            <div style={{ display: 'flex', gap: '4px' }}>
              <button
                onClick={() => setZoom(Math.min(10, zoom * 1.2))}
                style={{ padding: '4px 10px', fontSize: '12px', borderRadius: '4px', border: 'none', backgroundColor: '#16a34a', color: 'white', cursor: 'pointer' }}
              >
                +
              </button>
              <button
                onClick={() => setZoom(Math.max(0.1, zoom * 0.8))}
                style={{ padding: '4px 12px', fontSize: '12px', borderRadius: '4px', border: 'none', backgroundColor: '#dc2626', color: 'white', cursor: 'pointer' }}
              >
                −
              </button>
              <button
                onClick={resetView}
                style={{ padding: '4px 8px', fontSize: '11px', borderRadius: '4px', border: 'none', backgroundColor: '#ca8a04', color: 'white', cursor: 'pointer' }}
              >
                Reset
              </button>
            </div>
          </div>

          <div style={{ fontSize: '11px', color: '#999' }}>
            {isLoading ? 'Computing...' : `${primesSet.size} primes`}
          </div>
        </div>
      </div>

      {/* Canvas Area */}
      <div ref={containerRef} style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
        <canvas
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={handleWheel}
          onClick={handleCanvasClick}
          style={{ width: '100%', height: '100%', cursor: isDragging.current ? 'grabbing' : 'grab', display: 'block' }}
        />

        {selectedNumber && (
          <div style={{ position: 'absolute', top: '16px', left: '16px', width: '220px' }}>
            {getSelectedInfo()}
          </div>
        )}

        <div style={{ position: 'absolute', bottom: '16px', right: '16px', padding: '8px', backgroundColor: 'rgba(45, 45, 45, 0.9)', backdropFilter: 'blur(4px)', borderRadius: '8px', fontSize: '11px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#FFD700' }}></div>
              <span>Origin</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#AAAAAA' }}></div>
              <span>Composite</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#1E90FF' }}></div>
              <span>Eis. (p≡5)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#00CED1' }}></div>
              <span>Eis. (p≡11)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#8B0000' }}></div>
              <span>Rat. (p≡1)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#FF69B4' }}></div>
              <span>Rat. (p≡7)</span>
            </div>
          </div>
        </div>

        {isLoading && (
          <div style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ backgroundColor: '#2d2d2d', padding: '24px', borderRadius: '8px', boxShadow: '0 10px 25px rgba(0,0,0,0.3)' }}>
              <div style={{ width: '48px', height: '48px', border: '4px solid transparent', borderTopColor: '#3b82f6', borderBottomColor: '#3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto' }}></div>
              <p style={{ marginTop: '16px', fontSize: '14px' }}>Calculating primes...</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EisensteinSpiral;
