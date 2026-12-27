/**
 * Laboratory Engine for Evaluation of Leather Colour Fastness to Perspiration
 * Standard: ISO 11641:2012 / IUP 15 / SATRA TM426 / ISO 105-E04
 * Professional Slide Deck Architecture with 8 Slides including Comprehensive Results & Grade Interpretation
 */

(function () {
  'use strict';

  // State Management
  const state = {
    currentSlide: 1,
    maxUnlockedSlide: 1, // Strict sequential gate: student cannot skip ahead until current step is done
    specimenId: 'calf-black',
    solutionType: 'acidic', // 'acidic' (pH 5.5) or 'alkaline' (pH 8.0)

    step1: {
      stitched: false
    },
    step2: {
      initialTareWeight: '24.385',
      balanceTared: false,
      weighStage: 0, // 0: not weighed, 1: Histidine (0.50g), 2: NaCl (+5.00g -> 5.50g), 3: Phosphate (+2.50g -> 8.00g)
      reagentsWeighed: false,
      currentPH: 6.80,
      phCalibrated: false
    },
    step3: {
      immersed: false,
      pressedCount: 0,
      dwellProgress: 0,
      dwellComplete: false
    },
    step4: {
      platesInserted: false,
      weightApplied: false,
      screwsTightened: 0, // needs 2
      weightRemoved: false,
      locked: false
    },
    step5: {
      ovenLoaded: false,
      ovenRunning: false,
      cycleProgress: 0,
      cycleComplete: false
    },
    step6: {
      unfolded: false,
      conditioned: false
    },
    step7: {
      selectedChangeGrade: null,
      selectedStaining: {
        CA: null, CO: null, PA: null, PES: null, PAC: null, WO: null
      }
    },
    step8: {
      reviewed: true
    }
  };

  const $ = (id) => document.getElementById(id);

  function getSpecimen() {
    return window.LAB_STANDARDS.specimens.find(s => s.id === state.specimenId) || window.LAB_STANDARDS.specimens[0];
  }

  function getReagentConfig() {
    return window.LAB_STANDARDS.reagents[state.solutionType];
  }

  // Populate Apparatus Checklist in Sidebar
  function renderApparatusChecklist(stepNum) {
    const listEl = $('apparatus-checklist-content');
    if (!listEl) return;
    const items = window.LAB_STANDARDS.stepApparatusDirectory[stepNum] || [];
    let html = '';
    items.forEach(item => {
      html += `
        <li class="checklist-item">
          <span class="checklist-bullet">&bull;</span>
          <div>
            <strong>${item.name}</strong>
            <span class="item-spec-note">${item.spec}</span>
          </div>
        </li>
      `;
    });
    listEl.innerHTML = html;
  }

  // Populate "What to do" & "How to do" Guide Panes
  function renderGuidePanes(stepNum) {
    const guide = window.LAB_STANDARDS.studentPracticalGuide[stepNum];
    if (!guide) return;
    const whatEl = $('guide-what-content');
    const howEl = $('guide-how-content');
    if (whatEl) whatEl.innerHTML = guide.what;
    if (howEl) howEl.innerHTML = guide.how;
  }

  // Step Completion Gatekeeper (1 to 8)
  function isStepCompleted(stepNum) {
    switch (stepNum) {
      case 1: return state.step1.stitched;
      case 2: return state.step2.reagentsWeighed && state.step2.phCalibrated;
      case 3: return state.step3.immersed && state.step3.pressedCount >= 3 && state.step3.dwellComplete;
      case 4: return state.step4.platesInserted && state.step4.locked;
      case 5: return state.step5.cycleComplete;
      case 6: return state.step6.unfolded && state.step6.conditioned;
      case 7: return (state.step7.selectedChangeGrade !== null);
      case 8: return true;
      default: return false;
    }
  }

  // Update Next Step Button & Progress Bar Lock State
  function updateStepLockState() {
    const completed = isStepCompleted(state.currentSlide);
    const badge = $('step-completion-badge');
    const actionBanner = $('sop-action-content');
    const instructionBar = $('instruction-bar');
    const nextBtn = $('btn-slide-next');

    if (completed) {
      if (state.maxUnlockedSlide < state.currentSlide + 1 && state.currentSlide < 8) {
        state.maxUnlockedSlide = state.currentSlide + 1;
      }
      if (badge) {
        badge.textContent = (state.currentSlide === 8) 
          ? "EXPERIMENT COMPLETE - RESULTS CERTIFIED"
          : "STEP COMPLETED - NEXT STEP UNLOCKED";
        badge.className = "step-status-tag unlocked";
      }
      if (actionBanner) {
        actionBanner.className = "instruction-action-badge";
      }
      if (instructionBar) {
        instructionBar.className = "lab-instruction-bar completed";
      }
      if (nextBtn) {
        nextBtn.disabled = (state.currentSlide === 8);
        nextBtn.style.opacity = (state.currentSlide === 8) ? "0.4" : "1";
        nextBtn.style.cursor = (state.currentSlide === 8) ? "not-allowed" : "pointer";
      }
    } else {
      if (badge) {
        badge.textContent = "STEP INCOMPLETE - COMPLETE ACTIONS FIRST";
        badge.className = "step-status-tag locked";
      }
      if (actionBanner) {
        actionBanner.className = "instruction-action-badge pending";
      }
      if (instructionBar) {
        instructionBar.className = "lab-instruction-bar pending";
      }
      if (nextBtn) {
        nextBtn.disabled = false; // Always clickable so student gets clear guidance if not finished
        nextBtn.style.opacity = "0.7";
        nextBtn.style.cursor = "pointer";
      }
    }

    // Refresh progress strip clickability
    document.querySelectorAll('.progress-step').forEach((el, idx) => {
      const stepIdx = idx + 1;
      el.classList.remove('active', 'completed', 'disabled');
      if (stepIdx === state.currentSlide) {
        el.classList.add('active');
      } else if (isStepCompleted(stepIdx)) {
        el.classList.add('completed');
      } else if (stepIdx > state.maxUnlockedSlide) {
        el.classList.add('disabled');
      }
    });
  }

  // Slide Metadata Matrix (1 to 8)
  const slideMetadata = [
    {
      step: 1,
      title: "Specimen Sampling & Composite Sandwich Preparation",
      subtitle: "Sampling from official butt location (ISO 2418) and composite stitching (ISO 11641)",
      standard: "ISO 11641 Clause 5.1 & ISO 2418"
    },
    {
      step: 2,
      title: "Artificial Perspiration Preparation & pH Standardization",
      subtitle: "Analytical weighing of reagents and glass electrode calibration",
      standard: "ISO 11641 Clause 4.1 / 4.2"
    },
    {
      step: 3,
      title: "Liquor Impregnation & Mechanical De-aeration",
      subtitle: "Immersion at 50:1 liquor ratio and glass rod compaction for 100% wet pickup",
      standard: "ISO 11641 Clause 6.1"
    },
    {
      step: 4,
      title: "Perspirometer Assembly & 12.5 kPa Mechanical Loading",
      subtitle: "Placement between acrylic plates and spring tension locking under 4.50 kg load",
      standard: "ISO 11641 Clause 5.2 / SATRA TM426"
    },
    {
      step: 5,
      title: "Thermostatic Dwell in Air-Circulating Incubator (37.0 °C)",
      subtitle: "Controlled physiological thermal exposure for 4 hours ± 10 minutes",
      standard: "ISO 11641 Clause 6.2"
    },
    {
      step: 6,
      title: "Apparatus Disassembly & Specimen Conditioning",
      subtitle: "Unfolding at stitched hinge and drying in conditioning atmosphere (20 °C, 65% RH)",
      standard: "ISO 11641 Clause 6.3 & ISO 2419"
    },
    {
      step: 7,
      title: "Visual Colour Fastness Assessment in D65 Viewing Cabinet",
      subtitle: "Instrumental visual grading against ISO 105-A02 and ISO 105-A03 Grey Scales",
      standard: "ISO 105-A01, ISO 105-A02, ISO 105-A03"
    },
    {
      step: 8,
      title: "Comprehensive Test Results & Engineering Interpretation",
      subtitle: "Analytical assessment of grey scale ratings, footwear tolerances, and failure analysis",
      standard: "ISO 11641 / SATRA TM426 / ISO 105"
    }
  ];

  // Navigation Controller
  function goToSlide(slideNum) {
    if (slideNum < 1 || slideNum > 8) return;
    state.currentSlide = slideNum;

    // Update Banner & Headers
    const meta = slideMetadata[slideNum - 1];
    const slideNumEl = $('slide-number-display');
    if (slideNumEl) slideNumEl.textContent = `Slide ${slideNum} of 8`;
    $('slide-title-display').textContent = meta.title;
    $('slide-subtitle-display').textContent = meta.subtitle;
    $('slide-standard-display').textContent = meta.standard;
    const progressCounter = $('slide-progress-counter');
    if (progressCounter) progressCounter.textContent = `Step ${slideNum} of 8`;

    // Render Apparatus Checklist & Guide Panes
    renderApparatusChecklist(slideNum);
    renderGuidePanes(slideNum);

    // Update Nav Buttons
    const prevBtn = $('btn-slide-prev');
    if (prevBtn) prevBtn.disabled = (slideNum === 1);

    // Render Viewport
    switch (slideNum) {
      case 1: renderSlide1(); break;
      case 2: renderSlide2(); break;
      case 3: renderSlide3(); break;
      case 4: renderSlide4(); break;
      case 5: renderSlide5(); break;
      case 6: renderSlide6(); break;
      case 7: renderSlide7(); break;
      case 8: renderSlide8(); break;
    }

    // Show Test Configuration only on Slide 1
    const configCol = $('console-col-config');
    const panel = document.querySelector('.interactive-panel');
    if (configCol && panel) {
      if (slideNum === 1) {
        configCol.style.display = 'flex';
        panel.classList.remove('two-column');
      } else {
        configCol.style.display = 'none';
        panel.classList.add('two-column');
      }
    }

    updateStepLockState();
  }

  // ==========================================
  // SLIDE 1: Specimen Sampling & Stitching
  // ==========================================
  function renderSlide1() {
    const spec = getSpecimen();
    const bench = $('workbench-render-area');
    const sopText = $('sop-text-content');
    const sopAction = $('sop-action-content');
    const controls = $('step-controls-area');

    if (sopText) {
      sopText.innerHTML = `
      Cut a specimen of leather measuring <strong>100 mm × 40 mm</strong> from the official sampling position (butt region) specified in <strong>ISO 2418</strong> using a precision cutting die.
      Prepare a matching piece of multifibre adjacent fabric (<strong>ISO 105-F10 Type DW</strong>) of identical dimensions (100 mm × 40 mm).
      Place the grain surface of the leather in intimate face-to-face contact with the multifibre fabric and join along one of the 40 mm short edges using monofilament synthetic thread.
    `;
    }

    if (sopAction) {
      sopAction.textContent = state.step1.stitched 
        ? "Step Complete: Composite sandwich assembled. Proceed to Step 2 using 'Next Step'."
        : "Required Action: Click 'Stitch Composite Sandwich' to join leather grain to multifibre fabric.";
    }

    bench.innerHTML = `
      <div class="specimen-stage-display">
        <div class="specimen-pair-canvas">
          
          <!-- Realistic Leather Specimen -->
          <div class="realistic-leather-swatch leather-${spec.grainType}" style="background-color: ${spec.baseColor};" title="Test Specimen: ${spec.name}">
            <div style="font-size:0.75rem; font-weight:700; color:#fff; text-shadow:0 1px 2px #000; text-transform:uppercase;">
              Leather Specimen
            </div>
            
            <div style="font-size:0.78rem; font-weight:600; color:#fff; text-shadow:0 1px 2px #000; line-height:1.3;">
              ${spec.name}<br>
              <span style="font-size:0.68rem; font-weight:400; opacity:0.9;">Tannage: ${spec.tannage}</span>
            </div>

            <div style="display:flex; justify-content:space-between; align-items:flex-end;">
              <span class="leather-dimension-stamp">100 mm × 40 mm</span>
              <span style="font-size:0.65rem; color:#fff; text-shadow:0 1px 2px #000; font-family:var(--font-mono);">GRAIN SIDE</span>
            </div>
          </div>

          <div style="font-size:1.4rem; font-weight:700; color:#64748b;">+</div>

          <!-- Realistic Multifibre DW Strip -->
          <div class="realistic-multifibre-strip" title="Multifibre Adjacent Fabric (ISO 105-F10 DW)">
            <div class="multifibre-stripe stripe-acetate"><span>Acetate (CA)</span><span>DW-1</span></div>
            <div class="multifibre-stripe stripe-cotton"><span>Bleached Cotton (CO)</span><span>DW-2</span></div>
            <div class="multifibre-stripe stripe-polyamide"><span>Polyamide 6.6 (PA)</span><span>DW-3</span></div>
            <div class="multifibre-stripe stripe-polyester"><span>Polyester (PES)</span><span>DW-4</span></div>
            <div class="multifibre-stripe stripe-acrylic"><span>Acrylic (PAC)</span><span>DW-5</span></div>
            <div class="multifibre-stripe stripe-wool"><span>Wool (WO)</span><span>DW-6</span></div>
          </div>

        </div>

        <!-- Stitched Composite Result -->
        <div id="slide1-stitched-preview" style="display:${state.step1.stitched ? 'block' : 'none'};">
          <div class="stitched-composite-visual">
            <div class="seam-stitching-header">
              <span>STITCHED SEAM (40 mm)</span>
              <span>ISO 11641</span>
            </div>
            <div class="leather-${spec.grainType}" style="flex:1; background-color:${spec.baseColor}; padding:0.85rem; color:#fff; display:flex; flex-direction:column; justify-content:space-between;">
              <span style="font-size:0.75rem; font-weight:700; text-shadow:0 1px 2px #000;">COMPOSITE TEST SANDWICH</span>
              <span style="font-size:0.7rem; font-family:var(--font-mono); text-shadow:0 1px 2px #000;">Grain facing Multifibre DW strip</span>
              <span style="font-size:0.65rem; font-family:var(--font-mono); text-align:right; text-shadow:0 1px 2px #000;">100 mm × 40 mm</span>
            </div>
          </div>
        </div>

      </div>
    `;

    controls.innerHTML = `
      <button id="btn-stitch-sandwich" class="btn-action-primary">
        ${state.step1.stitched ? "Composite Sandwich Assembled & Stitched" : "Stitch Composite Sandwich (Grain to Fabric)"}
      </button>
    `;

    updateTelemetry(
      "Specimen Sandwich Status",
      "Dimensions",
      state.step1.stitched ? "100 mm × 40 mm (Assembled)" : "Unassembled",
      state.step1.stitched ? "Composite sandwich assembled and ready for immersion" : "Awaiting alignment and cross-stitching",
      state.step1.stitched
    );

    $('btn-stitch-sandwich').onclick = () => {
      state.step1.stitched = true;
      $('slide1-stitched-preview').style.display = 'block';
      $('btn-stitch-sandwich').textContent = "Composite Sandwich Assembled & Stitched";
      updateTelemetry(
        "Specimen Sandwich Status",
        "Dimensions",
        "100 mm × 40 mm (Assembled)",
        "Composite sandwich assembled and ready for immersion",
        true
      );
      updateStepLockState();
    };
  }

  // ==========================================
  // SLIDE 2: Reagents & pH Standardization (High-Contrast Crucible)
  // ==========================================
  function renderSlide2() {
    const config = getReagentConfig();
    const isAcid = state.solutionType === 'acidic';
    const targetPH = config.targetPH;
    const tolerance = config.phTolerance || (isAcid ? 0.2 : 0.1);
    const bench = $('workbench-render-area');
    const sopText = $('sop-text-content');
    const sopAction = $('sop-action-content');
    const controls = $('step-controls-area');

    if (sopText) {
      sopText.innerHTML = `
      Prepare fresh synthetic perspiration solution conforming to <strong>ISO 11641</strong>:
      Dissolve <strong>0.50 g L-Histidine monohydrochloride monohydrate</strong>, 
      <strong>5.00 g Sodium chloride</strong>, and 
      <strong>${isAcid ? '2.20 g NaH2PO4·2H2O' : '2.50 g Na2HPO4·2H2O'}</strong> in grade 3 distilled water; make up to 1000 mL in a Class A volumetric flask.
      Immerse calibrated glass combination electrode and adjust potentiometrically to 
      <strong>pH ${targetPH.toFixed(1)} ± ${tolerance.toFixed(1)}</strong> using 0.1 mol/L NaOH or dilute acid.
    `;
    }

    if (sopAction) {
      sopAction.textContent = (state.step2.reagentsWeighed && state.step2.phCalibrated)
        ? "Step Complete: Solution standardized. Proceed to Step 3 using 'Next Step'."
        : `Required Action: Tare balance, click 'Weigh Reagents' to dispense salts, then titrate until pH is within ± ${tolerance.toFixed(1)}.`;
    }

    const reagentsSequence = [
      {
        name: "L-Histidine monohydrochloride monohydrate",
        shortName: "L-HISTIDINE",
        label: "0.50 g L-Histidine",
        incremental: 0.500,
        cumulative: 0.500,
        bottleCode: "L-HISTIDINE<br>0.50 g<br>ISO 11641"
      },
      {
        name: "Sodium chloride (NaCl)",
        shortName: "NaCl",
        label: "5.00 g Sodium Chloride",
        incremental: 5.000,
        cumulative: 5.500,
        bottleCode: "NaCl<br>5.00 g<br>ANALYTICAL"
      },
      {
        name: isAcid ? "Sodium dihydrogen phosphate (NaH2PO4·2H2O)" : "Disodium hydrogen phosphate (Na2HPO4·2H2O)",
        shortName: isAcid ? "NaH2PO4" : "Na2HPO4",
        label: isAcid ? "2.20 g NaH2PO4·2H2O" : "2.50 g Na2HPO4·2H2O",
        incremental: isAcid ? 2.200 : 2.500,
        cumulative: isAcid ? 7.700 : 8.000,
        bottleCode: isAcid ? "NaH2PO4<br>2.20 g<br>ISO 11641" : "Na2HPO4<br>2.50 g<br>ISO 11641"
      }
    ];

    const currentStageIdx = state.step2.weighStage;
    const currentWeightDisplay = state.step2.reagentsWeighed 
      ? (isAcid ? '7.700' : '8.000') 
      : (state.step2.balanceTared 
          ? (currentStageIdx > 0 ? reagentsSequence[currentStageIdx - 1].cumulative.toFixed(3) : '0.000') 
          : (state.step2.initialTareWeight || '24.385'));

    const currentBottle = currentStageIdx < 3 ? reagentsSequence[currentStageIdx] : reagentsSequence[2];

    bench.innerHTML = `
      <div class="weighing-rig-complete">
        
        <!-- Amber Chemical Reagent Bottle (Dynamically updates for each salt) -->
        <div class="amber-reagent-bottle" id="active-reagent-bottle" title="${currentBottle.name}">
          <div class="bottle-stopper"></div>
          <div class="bottle-chem-label" id="bottle-label-text">
            ${currentBottle.bottleCode}
          </div>
        </div>

        <!-- Realistic Analytical Weighing Balance with Chamber & Working Red LED Display -->
        <div class="analytical-balance-wrapper" title="Analytical Weighing Balance">
          <img src="images/weighing_balance.png" alt="Analytical Balance" class="balance-photo-bg" />
          
          <!-- Working Red LED Display (Matching the instrument bezel) -->
          <div class="balance-led-screen">
            <span class="balance-red-led-digits" id="live-balance-value">
              ${currentWeightDisplay}
            </span>
          </div>

          <!-- Glass Chamber: Weighing Dish, Spatula & Powder Delivery -->
          <div class="balance-chamber-overlay">
            <!-- Animated Laboratory Spatula -->
            <div id="spatula-element" class="lab-spatula-visual">
              <div class="spatula-powder-tip" id="spatula-tip"></div>
            </div>

            <div id="falling-grains-stream" class="falling-grains-stream" style="display:none;"></div>

            <!-- Weighing Dish / Boat on the round metal pan -->
            <div class="weighing-boat-realistic" title="Weighing Dish on Metal Pan">
              <div class="crucible-lip-rim"></div>
              <div class="white-powder-crystals" id="salt-crystals" 
                   style="opacity:${currentStageIdx > 0 ? '1' : '0'}; transform:${currentStageIdx > 0 ? `scale(${0.4 + currentStageIdx * 0.2})` : 'scale(0.3)'};"></div>
            </div>
          </div>
        </div>

        <!-- Digital Benchtop pH Meter with Glass Combination Electrode (Integrated Realistic Apparatus) -->
        <div class="ph-apparatus-wrapper" title="Digital Benchtop pH Meter (ISO 11641)">
          <img src="images/ph_apparatus_full.png" alt="Digital pH Meter" class="ph-apparatus-photo" />

          <!-- Active Digital Display Screen matching console bezel -->
          <div class="ph-meter-led-screen" id="ph-meter-screen">
            <span class="ph-lcd-digits" id="live-ph-reading" style="color:${Math.abs(state.step2.currentPH - targetPH) <= (tolerance + 0.005) ? '#22c55e' : '#ef4444'};">
              ${state.step2.currentPH.toFixed(2)}
            </span>
          </div>

          <!-- Borosilicate Beaker resting on the stand base under the probe electrode -->
          <div class="ph-beaker-submerged" title="Synthetic Perspiration Solution">
            <div class="ph-beaker-glass-rim"></div>
            <div class="ph-beaker-fluid-body">
              <div class="ph-stir-bar"></div>
              <div class="ph-beaker-label-text">${isAcid ? 'Acidic pH 5.5' : 'Alkaline pH 8.0'}</div>
            </div>
          </div>
        </div>

      </div>
    `;

    const getWeighBtnLabel = () => {
      if (state.step2.weighStage === 0) return "1. Weigh L-Histidine (0.50 g)";
      if (state.step2.weighStage === 1) return "2. Weigh NaCl (5.00 g)";
      if (state.step2.weighStage === 2) return isAcid ? "3. Weigh NaH2PO4 (2.20 g)" : "3. Weigh Na2HPO4 (2.50 g)";
      return "All Reagents Weighed (Complete)";
    };

    controls.innerHTML = `
      <div style="display:flex; gap:0.4rem;">
        <button id="btn-tare-scale" class="btn-action-secondary" style="flex:1;" ${state.step2.balanceTared ? 'disabled' : ''}>
          Tare Balance
        </button>
        <button id="btn-weigh-salts" class="btn-action-primary" style="flex:1.6;" ${state.step2.balanceTared && !state.step2.reagentsWeighed ? '' : 'disabled'}>
          ${getWeighBtnLabel()}
        </button>
      </div>
      <div style="display:flex; gap:0.4rem; margin-top:0.3rem;">
        <button id="btn-titrate-acid" class="btn-action-secondary" style="flex:1;" ${state.step2.reagentsWeighed ? '' : 'disabled'}>
          - 0.1 M Acid
        </button>
        <button id="btn-titrate-base" class="btn-action-secondary" style="flex:1;" ${state.step2.reagentsWeighed ? '' : 'disabled'}>
          + 0.1 M NaOH
        </button>
      </div>
    `;

    const checkCalibration = () => {
      const diff = Math.abs(state.step2.currentPH - targetPH);
      state.step2.phCalibrated = (diff <= (tolerance + 0.005));
      const isOk = state.step2.phCalibrated;

      const digits = $('live-ph-reading');
      if (digits) {
        digits.textContent = state.step2.currentPH.toFixed(2);
        digits.style.color = isOk ? '#22c55e' : '#ef4444';
      }

      updateTelemetry(
        "Potentiometric Reading",
        "pH Units",
        `pH ${state.step2.currentPH.toFixed(2)}`,
        isOk ? `Standard compliant (${targetPH.toFixed(1)} ± ${tolerance.toFixed(1)})` : `Non-compliant: Adjust to target ${targetPH.toFixed(1)} ± ${tolerance.toFixed(1)}`,
        isOk
      );

      updateStepLockState();
    };

    $('btn-tare-scale').onclick = () => {
      state.step2.balanceTared = true;
      const display = $('live-balance-value');
      if (display) display.textContent = "0.000";
      const tareBtn = $('btn-tare-scale');
      if (tareBtn) tareBtn.disabled = true;
      const weighBtn = $('btn-weigh-salts');
      if (weighBtn) weighBtn.disabled = false;
      updateTelemetry(
        "Analytical Weighing Pan",
        "Tared Status",
        "0.000 g (Tared)",
        "Empty boat tared to zero. Ready for reagent additions.",
        true
      );
    };

    $('btn-weigh-salts').onclick = () => {
      const stageIdx = state.step2.weighStage;
      if (stageIdx >= 3) return;

      const currentReagent = reagentsSequence[stageIdx];
      const spatula = $('spatula-element');
      const stream = $('falling-grains-stream');
      const crystals = $('salt-crystals');
      const weighBtn = $('btn-weigh-salts');

      if (weighBtn) weighBtn.disabled = true;
      if (spatula) spatula.classList.add('spatula-pouring-anim');
      if (stream) stream.style.display = 'block';

      setTimeout(() => {
        state.step2.weighStage = stageIdx + 1;
        const targetCumulative = currentReagent.cumulative.toFixed(3);
        const display = $('live-balance-value');
        if (display) display.textContent = targetCumulative;

        if (crystals) {
          crystals.style.opacity = '1';
          crystals.style.transform = `scale(${0.4 + (stageIdx + 1) * 0.2})`;
        }
        if (spatula) spatula.classList.remove('spatula-pouring-anim');
        if (stream) stream.style.display = 'none';

        // Check if all 3 reagents have been weighed
        if (state.step2.weighStage >= 3) {
          state.step2.reagentsWeighed = true;
          if (weighBtn) {
            weighBtn.textContent = "All Reagents Weighed (Complete)";
            weighBtn.disabled = true;
          }
          const acidBtn = $('btn-titrate-acid');
          const baseBtn = $('btn-titrate-base');
          if (acidBtn) acidBtn.disabled = false;
          if (baseBtn) baseBtn.disabled = false;

          updateTelemetry(
            "Reagent Dissolution Status",
            "Cumulative Mass",
            `${targetCumulative} g (Complete)`,
            "All salts weighed into solution. Adjust pH using titrant buttons.",
            true
          );
          checkCalibration();
        } else {
          // Prepare next reagent bottle and button label
          const nextReagent = reagentsSequence[state.step2.weighStage];
          const bottleLabel = $('bottle-label-text');
          const bottleEl = $('active-reagent-bottle');
          if (bottleLabel) bottleLabel.innerHTML = nextReagent.bottleCode;
          if (bottleEl) bottleEl.title = nextReagent.name;

          if (weighBtn) {
            weighBtn.textContent = getWeighBtnLabel();
            weighBtn.disabled = false;
          }

          updateTelemetry(
            "Weighing in Progress",
            "Current Reading",
            `${targetCumulative} g`,
            `Added ${currentReagent.label}. Proceed to add ${nextReagent.label}.`,
            true
          );
        }
      }, 700);
    };

    $('btn-titrate-acid').onclick = () => {
      state.step2.currentPH = Math.max(3.0, +(state.step2.currentPH - 0.2).toFixed(2));
      checkCalibration();
    };

    $('btn-titrate-base').onclick = () => {
      state.step2.currentPH = Math.min(11.0, +(state.step2.currentPH + 0.2).toFixed(2));
      checkCalibration();
    };

    checkCalibration();
  }

  // ==========================================
  // SLIDE 3: Impregnation & Liquor Uptake
  // ==========================================
  function renderSlide3() {
    const spec = getSpecimen();
    const bench = $('workbench-render-area');
    const sopText = $('sop-text-content');
    const sopAction = $('sop-action-content');
    const controls = $('step-controls-area');

    if (sopText) {
      sopText.innerHTML = `
      Place the composite specimen into a flat-bottomed borosilicate crystallization dish containing synthetic perspiration.
      Maintain a liquor ratio of at least <strong>50:1</strong> (minimum 50 mL solution).
      Soak for <strong>30 minutes</strong> at room temperature (20 °C). 
      Press gently with a polished glass stirring rod to expel air pockets between the leather and the adjacent fabric.
      Pass specimen between two parallel glass rods or blot lightly on filter paper to leave exactly 100% wet pick-up.
    `;
    }

    if (sopAction) {
      if (state.step3.dwellComplete) {
        sopAction.textContent = "Step Complete: 30-min soak finished (100% pickup). Proceed to Step 4 using 'Next Step'.";
      } else if (state.step3.pressedCount < 3) {
        sopAction.textContent = `Required Action: Press Point ${state.step3.pressedCount + 1} with the glass stirring rod to expel trapped air pockets (${state.step3.pressedCount}/3 done).`;
      } else {
        sopAction.textContent = "Required Action: Mechanical de-aeration complete. Click 'Run 30-Min Soak Timer' to begin standard conditioning.";
      }
    }

    bench.innerHTML = `
      <div class="soaking-bench-assembly">
        
        <div class="crystallization-dish-viewport" title="Flat-bottomed Borosilicate Crystallization Dish (ISO 11641)">
          <!-- Dish Hover Tooltip Tag -->
          <div class="apparatus-hover-tag dish-tag">Flat-bottomed Borosilicate Crystallization Dish (ISO 11641)</div>

          <!-- 50 mL Liquor Graduation Indicator & High-Contrast Visible Badge -->
          <div class="dish-volume-indicator" title="Synthetic Perspiration Solution (50 mL, 50:1 Bath Ratio)">
            <div class="dish-grad-line"></div>
            <span class="dish-grad-badge">50 mL LIQUOR (50:1 RATIO)</span>
            <div class="apparatus-hover-tag liquor-tag">Synthetic Perspiration Liquor (50 mL, 50:1 Bath Ratio)</div>
          </div>

          <!-- Submerged Specimen with Interactive De-aeration Contact Points -->
          <div id="tray-specimen-submerged" class="leather-${spec.grainType} specimen-submerged-realistic" 
               style="width:220px; height:110px; background-color:${spec.baseColor}; border:1px solid #334155; border-radius:3px; box-shadow:0 3px 8px rgba(0,0,0,0.35); opacity:${state.step3.immersed ? '0.92' : '0.25'}; transition:opacity 0.3s; display:flex; align-items:center; justify-content:center; color:#fff; font-size:0.72rem; font-family:var(--font-mono); font-weight:700; text-shadow:0 1px 2px #000; position:relative;"
               title="Composite Test Sandwich (Click to Inspect)">
            <span>${state.step3.immersed ? "SUBMERGED COMPOSITE SPECIMEN" : "EMPTY TRAY (CLICK IMMERSE)"}</span>
            <div class="apparatus-hover-tag specimen-tag">Composite Test Sandwich (Leather + Multifibre DW Fabric)</div>

            <!-- Target De-aeration Contact Points (where glass rod taps) -->
            <div class="deaeration-point point-1" id="target-point-1" style="top:35px; left:45px;" title="Target Point 1: Click to Tap with Glass Rod">
              <div class="point-target-pulse ${state.step3.immersed && state.step3.pressedCount === 0 ? 'active' : ''}"></div>
              <div id="bubble-1" class="submerged-bubble" style="display:${state.step3.immersed && state.step3.pressedCount < 1 ? 'block' : 'none'};"></div>
              <div id="ripple-point-1" class="point-tap-ripple"></div>
              <span class="point-badge-label">Pt 1</span>
            </div>

            <div class="deaeration-point point-2" id="target-point-2" style="top:75px; left:110px;" title="Target Point 2: Click to Tap with Glass Rod">
              <div class="point-target-pulse ${state.step3.immersed && state.step3.pressedCount === 1 ? 'active' : ''}"></div>
              <div id="bubble-2" class="submerged-bubble" style="display:${state.step3.immersed && state.step3.pressedCount < 2 ? 'block' : 'none'};"></div>
              <div id="ripple-point-2" class="point-tap-ripple"></div>
              <span class="point-badge-label">Pt 2</span>
            </div>

            <div class="deaeration-point point-3" id="target-point-3" style="top:35px; left:175px;" title="Target Point 3: Click to Tap with Glass Rod">
              <div class="point-target-pulse ${state.step3.immersed && state.step3.pressedCount === 2 ? 'active' : ''}"></div>
              <div id="bubble-3" class="submerged-bubble" style="display:${state.step3.immersed && state.step3.pressedCount < 3 ? 'block' : 'none'};"></div>
              <div id="ripple-point-3" class="point-tap-ripple"></div>
              <span class="point-badge-label">Pt 3</span>
            </div>
          </div>

          <!-- Fire-Polished Glass Stirring Rod (Realistic Cylindrical Glass with Highlights & Rounded Tips) -->
          <div id="glass-stirring-rod" class="glass-stirring-rod-lifelike" title="Polished Glass Stirring Rod (Click to Tap Next Point)">
            <div class="glass-rod-highlight-beam"></div>
            <div class="glass-rod-core-refract"></div>
            <div class="glass-rod-tip-bead"></div>
            <div class="glass-rod-top-bead"></div>
            <div class="apparatus-hover-tag rod-tag">Polished Glass Stirring Rod (Mechanical De-aeration)</div>
          </div>
        </div>

        <div style="font-size:0.75rem; color:#64748b; font-family:var(--font-mono);">
          Bath Ratio: 50:1 | Volume: 50 mL | Temp: 20.0 °C | Air Expulsion: ${state.step3.pressedCount}/3 Press cycles
        </div>

      </div>
    `;

    controls.innerHTML = `
      <button id="btn-dish-immerse" class="btn-action-secondary" ${state.step3.immersed ? 'disabled' : ''}>
        1. Immerse Specimen in Solution
      </button>
      <button id="btn-dish-press" class="btn-action-secondary" ${state.step3.immersed && state.step3.pressedCount < 3 ? '' : 'disabled'}>
        ${state.step3.pressedCount < 3 ? `2. Press Point ${state.step3.pressedCount + 1} with Glass Rod (${state.step3.pressedCount}/3)` : '2. De-aeration Complete (3/3)'}
      </button>
      <button id="btn-dish-dwell" class="btn-action-primary" ${state.step3.pressedCount >= 3 && !state.step3.dwellComplete ? '' : 'disabled'}>
        3. Run 30-Min Soak Timer
      </button>
    `;

    updateTelemetry(
      "Impregnation Dwell",
      "Duration",
      state.step3.dwellComplete ? "30 min (Completed)" : `${state.step3.dwellProgress} min`,
      state.step3.dwellComplete ? "Full liquor uptake (100% absorption) achieved" : `Air expulsion: ${state.step3.pressedCount}/3 points de-aerated`,
      state.step3.dwellComplete
    );

    $('btn-dish-immerse').onclick = () => {
      state.step3.immersed = true;
      renderSlide3();
    };

    const tampWithRod = () => {
      if (!state.step3.immersed || state.step3.pressedCount >= 3) return;
      const currentPoint = state.step3.pressedCount + 1; // 1, 2, or 3
      const rod = $('glass-stirring-rod');
      const pressBtn = $('btn-dish-press');
      if (pressBtn) pressBtn.disabled = true;

      // Add target point-specific tap animation class
      const tapClass = `rod-tamping-point-${currentPoint}`;
      if (rod) {
        rod.classList.remove('rod-tamping-point-1', 'rod-tamping-point-2', 'rod-tamping-point-3', 'rod-pressing-action');
        rod.classList.add(tapClass);
      }

      // Trigger point contact ripple and bubble pop at exact tap impact moment (~380ms)
      setTimeout(() => {
        const ripple = $(`ripple-point-${currentPoint}`);
        if (ripple) ripple.classList.add('active');
        const bubble = $(`bubble-${currentPoint}`);
        if (bubble) {
          bubble.style.transition = 'transform 0.3s ease, opacity 0.3s ease';
          bubble.style.transform = 'scale(1.8)';
          bubble.style.opacity = '0';
        }
      }, 380);

      // Finish tap motion and advance to next state (~850ms)
      setTimeout(() => {
        if (rod) rod.classList.remove(tapClass);
        state.step3.pressedCount = currentPoint;
        renderSlide3();
      }, 850);
    };

    $('btn-dish-press').onclick = tampWithRod;
    $('glass-stirring-rod').onclick = tampWithRod;
    for (let i = 1; i <= 3; i++) {
      const targetEl = $(`target-point-${i}`);
      if (targetEl) targetEl.onclick = tampWithRod;
    }

    $('btn-dish-dwell').onclick = () => {
      $('btn-dish-dwell').disabled = true;
      let val = 0;
      const timer = setInterval(() => {
        val += 6;
        state.step3.dwellProgress = val;
        updateTelemetry(
          "Impregnation Dwell",
          "Duration",
          `${val} min`,
          "Simulating 30-minute dwell",
          false
        );
        if (val >= 30) {
          clearInterval(timer);
          state.step3.dwellComplete = true;
          updateTelemetry(
            "Impregnation Dwell",
            "Duration",
            "30 min (Completed)",
            "Full liquor uptake (100% absorption) achieved",
            true
          );
          updateStepLockState();
        }
      }, 150);
    };
  }

  // ==========================================
  // SLIDE 4: Perspirometer Assembly & Loading
  // ==========================================
  function renderSlide4() {
    const spec = getSpecimen();
    const bench = $('workbench-render-area');
    const sopText = $('sop-text-content');
    const sopAction = $('sop-action-content');
    const controls = $('step-controls-area');

    if (sopText) {
      sopText.innerHTML = `
      Place the wet composite specimen flat between two smooth acrylic separator plates (115 mm × 60 mm × 1.5 mm).
      Mount the plates into the stainless steel perspirometer frame.
      Apply the calibrated dead weight mass of <strong>4.50 kg</strong> (exerting <strong>12.5 ± 0.9 kPa</strong> uniform pressure).
      Tighten the two knurled thumb nuts evenly to compress the internal calibrated springs and lock the pressure, then lift off the dead weight before oven transfer.
    `;
    }

    if (sopAction) {
      sopAction.textContent = (state.step4.locked)
        ? "Step Complete: Perspirometer clamped under 12.5 kPa. Proceed to Step 5 using 'Next Step'."
        : "Required Action: Insert specimen between plates, apply 4.50 kg load, tighten both locking nuts, then remove dead load.";
    }

    bench.innerHTML = `
      <div class="perspirometer-stage-assembly">
        
        <!-- Photorealistic Perspirometer Rig (Transparent Cutout, ISO 11641 / SATRA TM426) -->
        <div class="perspirometer-photo-rig" title="Stainless Steel Perspirometer (ISO 11641 Clause 5.2)">
          <!-- Base Stainless Steel Apparatus Frame (Clean Transparent Cutout, No Weight Initially) -->
          <img src="images/perspirometer_frame_clean.png" alt="Stainless Steel Perspirometer Frame" class="perspirometer-photo-bg" />

          <!-- Interactive Hover Tooltip for Frame -->
          <div class="persp-hover-tag frame-tag">Stainless Steel Perspirometer Frame (ISO 11641 / SATRA TM426)</div>

          <!-- 4.50 kg Dead Weight: Starting with NO weight, animates in on apply, lifts off on remove -->
          ${!state.step4.weightApplied ? `
            <div class="deadweight-dropzone ${state.step4.platesInserted ? 'ready-to-load' : 'dormant'}" 
                 id="deadweight-overlay" title="${state.step4.platesInserted ? 'Click to Apply 4.50 kg Dead Load' : 'Insert specimen first'}">
              <span class="dw-dropzone-pulse">${state.step4.platesInserted ? '↓ CLICK TO APPLY 4.50 kg DEAD LOAD ↓' : 'Awaiting Specimen Insertion'}</span>
              <div class="persp-hover-tag dw-tag">4.50 kg Dead Weight Loading Zone</div>
            </div>
          ` : (!state.step4.weightRemoved ? `
            <div class="deadweight-loaded-assembly dw-dropped-in" 
                 id="deadweight-overlay" title="Calibrated 4.50 kg Dead Weight Mass (Click to Remove after Tightening)">
              <img src="images/perspirometer_weight_clean.png" alt="4.50 kg Calibrated Dead Weight" class="deadweight-cutout-img" />
              
              <div class="dw-status-callout active">
                <span class="dw-calib-pill">4.50 kg DEAD LOAD APPLIED</span>
                <span class="dw-pressure-pill">12.5 ± 0.9 kPa Uniform Pressure</span>
                <div class="dw-arrow-indicator">↓↓ MECHANICAL COMPRESSION ↓↓</div>
              </div>
              <div class="persp-hover-tag dw-tag">Calibrated Dead Weight Mass (4.50 kg ± 0.05 kg)</div>
            </div>
          ` : `
            <!-- Dead load removed: top plate is clean and spring-locked -->
          `)}

          <!-- Knurled Locking Thumbscrews (Left & Right) -->
          <div class="persp-locking-nut left-nut ${state.step4.nutLeftLocked || state.step4.screwsTightened >= 1 ? 'tightened' : ''}" 
               id="nut-left" title="Knurled Locking Thumbscrew (Left) - Click to Tighten">
            <div class="nut-tighten-glow"></div>
            <div class="persp-hover-tag nut-left-tag">Left Knurled Locking Nut ${state.step4.nutLeftLocked || state.step4.screwsTightened >= 1 ? '(Locked)' : '(Click to Lock)'}</div>
          </div>

          <div class="persp-locking-nut right-nut ${state.step4.nutRightLocked || state.step4.screwsTightened >= 2 ? 'tightened' : ''}" 
               id="nut-right" title="Knurled Locking Thumbscrew (Right) - Click to Tighten">
            <div class="nut-tighten-glow"></div>
            <div class="persp-hover-tag nut-right-tag">Right Knurled Locking Nut ${state.step4.nutRightLocked || state.step4.screwsTightened >= 2 ? '(Locked)' : '(Click to Lock)'}</div>
          </div>

          <!-- Spring Tension Compression Markers -->
          <div class="spring-status-marker left-spring ${state.step4.weightApplied || state.step4.locked ? 'compressed' : ''}" title="Internal Calibrated Spring (Left)">
            <div class="spring-glow"></div>
          </div>
          <div class="spring-status-marker right-spring ${state.step4.weightApplied || state.step4.locked ? 'compressed' : ''}" title="Internal Calibrated Spring (Right)">
            <div class="spring-glow"></div>
          </div>

          <!-- Specimen Loading Bay (In the exact slot between Middle Clamping Plate & Bottom Base Plate) -->
          <div class="perspirometer-loading-bay ${state.step4.platesInserted ? 'loaded' : 'empty'}" 
               id="persp-bay" title="Perspirometer Specimen Loading Bay">
            
            ${!state.step4.platesInserted ? `
              <div class="bay-empty-placeholder">
                <span class="bay-empty-pulse">[ Click to Insert Acrylic Plates & Specimen Sandwich ]</span>
              </div>
            ` : `
              <div class="realistic-acrylic-pack-assembly ${state.step4.weightApplied || state.step4.locked ? 'clamped-down' : ''}">
                <div class="realistic-acrylic-plate top-plate" title="Smooth Acrylic Separator Plate (115 mm × 60 mm × 1.5 mm)">
                  <span class="acrylic-reflection-glare"></span>
                  <span class="plate-spec-code">ACRYLIC SEPARATOR PLATE (115×60×1.5 mm)</span>
                </div>
                
                <!-- Composite Specimen Sandwich (Leather + Multifibre DW) -->
                <div class="clamped-composite-sandwich leather-${spec.grainType}" 
                     style="background-color:${spec.baseColor};" title="Composite Specimen Sandwich (Grain Face Intimate Contact with Multifibre DW)">
                  <span class="sandwich-leather-label">${spec.name.toUpperCase()} (GRAIN FACE)</span>
                  <div class="multifibre-edge-indicator" title="Multifibre DW Fabric (100 mm × 40 mm)">
                    <span class="dw-stripe co" title="Cotton DW-2"></span>
                    <span class="dw-stripe pa" title="Polyamide DW-3"></span>
                    <span class="dw-stripe pes" title="Polyester DW-4"></span>
                    <span class="dw-stripe pac" title="Acrylic DW-5"></span>
                    <span class="dw-stripe wo" title="Wool DW-6"></span>
                  </div>
                </div>

                <div class="realistic-acrylic-plate bottom-plate" title="Smooth Acrylic Separator Plate (115 mm × 60 mm × 1.5 mm)">
                  <span class="acrylic-reflection-glare"></span>
                </div>
              </div>
            `}
            <div class="persp-hover-tag bay-tag">Acrylic Separator Plates & Specimen Pack (115 mm × 60 mm)</div>
          </div>

        </div>

        <!-- Status indicator when weight removed & clamped -->
        ${state.step4.locked ? `
          <div class="persp-lock-success-badge">
            <span style="color:#22c55e; font-weight:800;">✓</span>
            <span>4.50 kg DEAD LOAD REMOVED — 12.5 kPa UNIFORM PRESSURE LOCKED IN SPRINGS</span>
          </div>
        ` : ''}

        <!-- ISO Technical Telemetry Strip -->
        <div class="perspirometer-spec-footnote">
          ISO 11641:2012 Clause 5.2 | SATRA TM426 | Specimen Area: 40 cm² | Mass: 4.50 kg | Clamping: 12.5 ± 0.9 kPa
        </div>

      </div>
    `;

    controls.innerHTML = `
      <button id="btn-persp-insert" class="btn-action-secondary" ${state.step4.platesInserted ? 'disabled' : ''}>
        1. Insert Specimen Between Acrylic Plates
      </button>
      <button id="btn-persp-weight" class="btn-action-secondary" ${state.step4.platesInserted && !state.step4.weightApplied ? '' : 'disabled'}>
        2. Apply 4.50 kg Dead Load (12.5 kPa)
      </button>
      <button id="btn-persp-tighten" class="btn-action-secondary" ${state.step4.weightApplied && state.step4.screwsTightened < 2 ? '' : 'disabled'}>
        3. Tighten Locking Nuts (${state.step4.screwsTightened}/2)
      </button>
      <button id="btn-persp-remove" class="btn-action-primary" ${state.step4.screwsTightened >= 2 && !state.step4.weightRemoved ? '' : 'disabled'}>
        4. Remove Dead Load (Spring Locked)
      </button>
    `;

    updateTelemetry(
      "Mechanical Clamping Load",
      "Pressure",
      state.step4.locked ? "12.5 kPa (Locked)" : (state.step4.weightApplied ? "12.5 kPa (Dead Load)" : "0.0 kPa"),
      state.step4.locked ? "Standard uniform pressure locked in internal springs" : "Apparatus awaiting loading & clamping",
      state.step4.locked
    );

    $('btn-persp-insert').onclick = () => {
      state.step4.platesInserted = true;
      renderSlide4();
    };

    $('btn-persp-weight').onclick = () => {
      state.step4.weightApplied = true;
      renderSlide4();
    };

    $('btn-persp-tighten').onclick = () => {
      if (!state.step4.nutLeftLocked) {
        state.step4.nutLeftLocked = true;
      } else {
        state.step4.nutRightLocked = true;
      }
      state.step4.screwsTightened = (state.step4.nutLeftLocked ? 1 : 0) + (state.step4.nutRightLocked ? 1 : 0);
      renderSlide4();
    };

    $('btn-persp-remove').onclick = () => {
      state.step4.weightRemoved = true;
      state.step4.locked = true;
      renderSlide4();
      updateStepLockState();
    };

    // Direct clickable apparatus parts
    const bayEl = $('persp-bay');
    if (bayEl && !state.step4.platesInserted) {
      bayEl.onclick = () => {
        state.step4.platesInserted = true;
        renderSlide4();
      };
    }

    const dwEl = $('deadweight-overlay');
    if (dwEl) {
      dwEl.onclick = () => {
        if (state.step4.platesInserted && !state.step4.weightApplied) {
          state.step4.weightApplied = true;
          renderSlide4();
        } else if (state.step4.screwsTightened >= 2 && !state.step4.weightRemoved) {
          state.step4.weightRemoved = true;
          state.step4.locked = true;
          renderSlide4();
          updateStepLockState();
        }
      };
    }

    const nutLeft = $('nut-left');
    if (nutLeft) {
      nutLeft.onclick = () => {
        if (state.step4.weightApplied && !state.step4.nutLeftLocked) {
          state.step4.nutLeftLocked = true;
          state.step4.screwsTightened = (state.step4.nutLeftLocked ? 1 : 0) + (state.step4.nutRightLocked ? 1 : 0);
          renderSlide4();
        }
      };
    }

    const nutRight = $('nut-right');
    if (nutRight) {
      nutRight.onclick = () => {
        if (state.step4.weightApplied && !state.step4.nutRightLocked) {
          state.step4.nutRightLocked = true;
          state.step4.screwsTightened = (state.step4.nutLeftLocked ? 1 : 0) + (state.step4.nutRightLocked ? 1 : 0);
          renderSlide4();
        }
      };
    }
  }

  // ==========================================
  // SLIDE 5: Incubation (37.0 °C for 4 Hours)
  // ==========================================
  function renderSlide5() {
    const bench = $('workbench-render-area');
    const sopText = $('sop-text-content');
    const sopAction = $('sop-action-content');
    const controls = $('step-controls-area');

    if (sopText) {
      sopText.innerHTML = `
      Transfer the locked perspirometer into a precision laboratory incubator maintained at human body core temperature: 
      <strong>37.0 °C ± 2.0 °C</strong>.
      Incubate undisturbed for <strong>4 hours ± 10 minutes</strong>.
      This accelerates dye extraction and replicates human perspiration conditions inside a closed footwear microclimate.
    `;
    }

    if (sopAction) {
      sopAction.textContent = (state.step5.cycleComplete)
        ? "Step Complete: 4-hour incubation complete. Proceed to Step 6 using 'Next Step'."
        : "Required Action: Load perspirometer into incubator, then click 'Run 4-Hour Incubation Cycle'.";
    }

    bench.innerHTML = `
      <div class="incubator-sim-stage">
        <div class="incubator-body-container">
          <!-- Open incubator showing stainless steel interior chamber & shelves -->
          <img src="images/incubator_open_unified.png" class="incubator-open-img" alt="Incubator Chamber Open" style="opacity: ${state.step5.cycleComplete || state.step5.ovenRunning ? '0' : '1'};">
          
          <!-- Closed incubator door when 4-hour cycle is running or complete -->
          <img src="images/incubator_closed_unified.png" class="incubator-closed-img" alt="Incubator Door Closed" style="opacity: ${state.step5.cycleComplete || state.step5.ovenRunning ? '1' : '0'};">

          <!-- Inside Chamber: Perspirometer Apparatus Target Placement -->
          <div class="incubator-chamber-target" style="display: ${state.step5.cycleComplete || state.step5.ovenRunning ? 'none' : 'flex'};">
            <div id="oven-unit-loaded" class="incubator-perspirometer-in-chamber ${state.step5.ovenLoaded ? 'loaded' : ''}">
              <img src="images/perspirometer_frame_clean.png" alt="Perspirometer Frame with Specimen">
              
              <!-- Badge: PERSPIROMETER UNIT LOADED / Uniform 12.5 kPa Pressure Active -->
              <div class="incubator-persp-status-badge" style="display: ${state.step5.ovenLoaded ? 'block' : 'none'};">
                PERSPIROMETER UNIT LOADED
                <span class="sub-status">Uniform 12.5 kPa Pressure Active</span>
              </div>
            </div>
          </div>

          <!-- Digital Telemetry / PID Controller Overlay on Incubator Front -->
          <div class="incubator-control-overlay">
            <div class="incubator-display-cell">
              <span class="incubator-display-label">PROCESS (PV)</span>
              <span class="incubator-led-pv">37.0 °C</span>
            </div>
            <div class="incubator-display-cell">
              <span class="incubator-display-label">DWELL TIMER</span>
              <span class="incubator-led-timer" id="pid-dwell-timer">
                ${state.step5.cycleComplete ? '4h 00m' : (state.step5.cycleProgress > 0 ? `${Math.floor(state.step5.cycleProgress * 0.04)}h 00m` : '0h 00m')}
              </span>
            </div>
            <div class="incubator-display-cell">
              <span class="incubator-display-label">SETPOINT</span>
              <span class="incubator-led-sv">SV: 37.0 °C</span>
            </div>
          </div>
        </div>
      </div>
    `;

    controls.innerHTML = `
      <button id="btn-oven-load" class="btn-action-secondary" ${state.step5.ovenLoaded ? 'disabled' : ''}>
        1. Load Perspirometer into Incubator
      </button>
      <button id="btn-oven-start" class="btn-action-primary" ${state.step5.ovenLoaded && !state.step5.cycleComplete ? '' : 'disabled'}>
        2. Run 4-Hour Incubation Cycle
      </button>
    `;

    updateTelemetry(
      "Incubator Thermal Dwell",
      "Time / Temp",
      state.step5.cycleComplete ? "4.0 h at 37.0 °C" : (state.step5.ovenLoaded ? "0.0 h at 37.0 °C (Loaded)" : "0.0 h at 37.0 °C (Awaiting Load)"),
      state.step5.cycleComplete 
        ? "Thermal incubation complete conforming to ISO 11641 (4h at 37 °C)" 
        : (state.step5.ovenLoaded 
            ? "Perspirometer loaded; ready to initiate 4-hour cycle" 
            : "Incubator conditioned at 37.0 °C; load locked perspirometer"),
      state.step5.cycleComplete
    );

    $('btn-oven-load').onclick = () => {
      state.step5.ovenLoaded = true;
      const unitEl = $('oven-unit-loaded');
      if (unitEl) {
        unitEl.classList.add('loaded');
        const badge = unitEl.querySelector('.incubator-persp-status-badge');
        if (badge) badge.style.display = 'block';
      }
      $('btn-oven-load').disabled = true;
      $('btn-oven-start').disabled = false;
      updateTelemetry(
        "Incubator Thermal Dwell",
        "Time / Temp",
        "0.0 h at 37.0 °C (Loaded)",
        "Perspirometer unit loaded with 12.5 kPa active pressure; ready to run cycle",
        true
      );
    };

    $('btn-oven-start').onclick = () => {
      $('btn-oven-start').disabled = true;
      state.step5.ovenRunning = true;

      // Close door visually when starting incubation
      const openImg = document.querySelector('.incubator-open-img');
      const closedImg = document.querySelector('.incubator-closed-img');
      const chamberTarget = document.querySelector('.incubator-chamber-target');
      if (openImg) openImg.style.opacity = '0';
      if (closedImg) closedImg.style.opacity = '1';
      if (chamberTarget) chamberTarget.style.display = 'none';

      let prog = 0;
      const intv = setInterval(() => {
        prog += 10;
        state.step5.cycleProgress = prog;
        const h = Math.floor(prog * 0.04);
        const m = Math.floor((prog * 0.04 - h) * 60);
        const timerEl = $('pid-dwell-timer');
        if (timerEl) {
          timerEl.textContent = `${h}h ${m < 10 ? '0' : ''}${m}m`;
        }

        updateTelemetry(
          "Incubator Thermal Dwell",
          "Time / Temp",
          `${(prog * 0.04).toFixed(1)} h at 37.0 °C`,
          `Incubation cycle in progress (${prog}% elapsed)`,
          false
        );

        if (prog >= 100) {
          clearInterval(intv);
          state.step5.cycleRunning = false;
          state.step5.cycleComplete = true;
          if (timerEl) {
            timerEl.textContent = "4h 00m";
          }
          updateTelemetry(
            "Incubator Thermal Dwell",
            "Time / Temp",
            "4.0 h at 37.0 °C",
            "Thermal incubation complete conforming to ISO 11641 (4h at 37.0 °C)",
            true
          );
          if (sopAction) {
            sopAction.textContent = "Step Complete: 4-hour incubation complete. Proceed to Step 6 using 'Next Step'.";
          }
          updateStepLockState();
        }
      }, 150);
    };
  }

  // ==========================================
  // SLIDE 6: Disassembly & Conditioning
  // ==========================================
  function renderSlide6() {
    const spec = getSpecimen();
    const bench = $('workbench-render-area');
    const sopText = $('sop-text-content');
    const sopAction = $('sop-action-content');
    const controls = $('step-controls-area');

    if (sopText) {
      sopText.innerHTML = `
      Remove the perspirometer from the incubator and release the clamping screws.
      Unfold the composite specimen so that leather and multifibre fabric touch only along the stitched seam.
      Suspend in standard conditioning atmosphere (<strong>20 °C ± 2 °C, 65% ± 4% RH</strong> conforming to <strong>ISO 2419</strong>) to dry at a temperature not exceeding 60 °C.
      Allow to condition for at least 4 hours before visual evaluation.
    `;
    }

    if (sopAction) {
      sopAction.textContent = (state.step6.conditioned)
        ? "Step Complete: Specimen conditioned to equilibrium. Proceed to Step 7 using 'Next Step'."
        : "Required Action: Unfold specimen at hinge seam, then click 'Condition in Standard Atmosphere'.";
    }

    bench.innerHTML = `
      <div style="display:flex; flex-direction:column; align-items:center; gap:1.5rem;">
        
        <div style="background:#ffffff; border:1px solid #cbd5e1; padding:2rem; box-shadow:0 2px 8px rgba(0,0,0,0.1); display:flex; gap:2.5rem; align-items:center;">
          
          <!-- Tested Leather Half -->
          <div class="realistic-leather-swatch leather-${spec.grainType}" style="width:130px; height:200px; background-color:${spec.baseColor};" title="Tested Specimen">
            <span style="font-size:0.65rem; font-weight:700; color:#fff; text-shadow:0 1px 2px #000;">TESTED LEATHER</span>
            <span style="font-size:0.65rem; font-family:var(--font-mono); color:#fff; text-align:center; text-shadow:0 1px 2px #000;">Grain Surface</span>
            <span style="font-size:0.6rem; color:#fff; opacity:0.85; text-shadow:0 1px 2px #000;">20 °C / 65% RH</span>
          </div>

          <!-- Stitched Hinge Seam -->
          <div style="width:3px; height:180px; background:#0969da;" title="Stitched hinge seam"></div>

          <!-- Stained Multifibre Fabric Half -->
          <div class="realistic-multifibre-strip" style="width:130px; height:200px;">
            <div class="multifibre-stripe stripe-acetate"><span>CA</span><span>DW-1</span></div>
            <div class="multifibre-stripe stripe-cotton"><span>CO</span><span>DW-2</span></div>
            <div class="multifibre-stripe stripe-polyamide"><span>PA</span><span>DW-3</span></div>
            <div class="multifibre-stripe stripe-polyester"><span>PES</span><span>DW-4</span></div>
            <div class="multifibre-stripe stripe-acrylic"><span>PAC</span><span>DW-5</span></div>
            <div class="multifibre-stripe stripe-wool"><span>WO</span><span>DW-6</span></div>
          </div>
        </div>

        <div style="font-size:0.75rem; color:#64748b; font-family:var(--font-mono);">
          Standard Conditioning Atmosphere: ISO 2419 (20.0 °C ± 2.0 °C, 65% ± 4% RH)
        </div>

      </div>
    `;

    controls.innerHTML = `
      <button id="btn-unfold-spec" class="btn-action-secondary" ${state.step6.unfolded ? 'disabled' : ''}>
        1. Unfold Specimen at Stitched Seam
      </button>
      <button id="btn-cond-spec" class="btn-action-primary" ${state.step6.unfolded && !state.step6.conditioned ? '' : 'disabled'}>
        2. Condition in Standard Atmosphere
      </button>
    `;

    updateTelemetry(
      "Atmospheric Conditioning",
      "Condition",
      state.step6.conditioned ? "Conditioned (Ready)" : "Unconditioned",
      state.step6.conditioned ? "Moisture equilibrium reached; proceed to D65 light booth" : "Awaiting drying and conditioning",
      state.step6.conditioned
    );

    $('btn-unfold-spec').onclick = () => {
      state.step6.unfolded = true;
      $('btn-unfold-spec').disabled = true;
      $('btn-cond-spec').disabled = false;
    };

    $('btn-cond-spec').onclick = () => {
      state.step6.conditioned = true;
      $('btn-cond-spec').disabled = true;
      updateTelemetry(
        "Atmospheric Conditioning",
        "Condition",
        "Conditioned (Ready)",
        "Moisture equilibrium reached; proceed to D65 light booth",
        true
      );
      updateStepLockState();
    };
  }

  // ==========================================
  // SLIDE 7: D65 Visual Assessment Studio
  // ==========================================
  function renderSlide7() {
    const spec = getSpecimen();
    const isAcid = state.solutionType === 'acidic';
    const testedColor = isAcid ? spec.bleedColorAcid : spec.bleedColorAlkaline;
    const bench = $('workbench-render-area');
    const sopText = $('sop-text-content');
    const sopAction = $('sop-action-content');
    const controls = $('step-controls-area');

    // Auto-fill Part B multifibre staining parameters based on specimen & test solution
    const expectedStains = isAcid ? spec.expectedAcid.staining : spec.expectedAlkaline.staining;
    Object.keys(expectedStains).forEach(fiberKey => {
      if (!state.step7.selectedStaining[fiberKey]) {
        state.step7.selectedStaining[fiberKey] = expectedStains[fiberKey];
      }
    });

    const expectedGrade = isAcid ? spec.expectedAcid.changeGrade : spec.expectedAlkaline.changeGrade;

    if (sopText) {
      sopText.innerHTML = `
      Evaluate test specimens in a standard viewing cabinet under <strong>CIE Illuminant D65 (6500 K Artificial Daylight)</strong> 
      with a <strong>45° / 0° viewing geometry</strong> on a neutral Munsell N5 background.
      <br><strong>Part A (Manual Evaluation):</strong> Observe the original unexposed leather vs. the perspiration-exposed leather swatch in the booth, then click the matching ISO 105-A02 Grey Scale chip below.
      <br><strong>Part B (Automated):</strong> The adjacent multifibre fabric (DW) staining parameters are auto-calibrated according to ISO 105-A03 spectrophotometric tolerances.
    `;
    }

    if (sopAction) {
      sopAction.textContent = (state.step7.selectedChangeGrade !== null)
        ? `Step Complete: Part A Grade ${state.step7.selectedChangeGrade} selected. Click 'Next Step' to view the Comprehensive Analysis & Test Certificate on Slide 8.`
        : "Required Action: Carefully evaluate Part A in the light booth and click the corresponding ISO Grey Scale chip below to select Leather Colour Change grade.";
    }

    // Light Booth SVG View
    bench.innerHTML = `
      <div class="light-booth-view">
        <div class="booth-luminaire-hood">
          <span>CIE STANDARD ILLUMINANT D65 (6500 K)</span>
          <span>GEOMETRY: 45°/0°</span>
        </div>

        <div class="booth-cavity">
          <div class="viewing-easel-45deg">
            
            <!-- Reference Untested Specimen -->
            <div class="sample-holder-aperture">
              <div class="aperture-mask">
                <div class="specimen-swatch-view leather-${spec.grainType}" style="background-color: ${spec.baseColor};"></div>
              </div>
              <span style="font-size:0.7rem; font-family:var(--font-mono); color:#e2e8f0;">Original Reference</span>
            </div>

            <!-- Tested Specimen Under Solution -->
            <div class="sample-holder-aperture">
              <div class="aperture-mask">
                <div class="specimen-swatch-view leather-${spec.grainType}" style="background-color: ${testedColor};"></div>
              </div>
              <span style="font-size:0.7rem; font-family:var(--font-mono); color:#e2e8f0;">
                Exposed (${state.solutionType.toUpperCase()} pH ${isAcid ? '5.5' : '8.0'})
              </span>
            </div>

          </div>
        </div>
      </div>
    `;

    // Controls: ISO 105-A02 Grey Scale Selector & Multifibre Staining Table
    controls.innerHTML = `
      <div style="background:#eff6ff; border:1px solid #bfdbfe; border-radius:4px; padding:0.5rem 0.75rem; margin-bottom:0.75rem;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span style="font-size:0.78rem; font-weight:700; color:#1e40af;">
            Part A: Leather Colour Change (ISO 105-A02) &mdash; Manual Grading
          </span>
          <span style="font-size:0.68rem; background:#dbeafe; color:#1e40af; font-weight:700; padding:2px 8px; border-radius:10px;">
            ${state.step7.selectedChangeGrade ? `Selected: Grade ${state.step7.selectedChangeGrade}` : 'Selection Required'}
          </span>
        </div>
        <div style="font-size:0.68rem; color:#3b82f6; margin-top:0.25rem; line-height:1.35;">
          <strong>Guide / Instructions:</strong> Look at the contrast between the <em>Original Reference</em> and <em>Exposed Leather</em> above in the D65 light booth. 
          Select the chip from the 9-grade ISO Grey Scale below whose contrast difference closest matches this visual difference (Expected: <strong>Grade ${expectedGrade}</strong>).
        </div>
      </div>

      <div class="iso-greyscale-strip" id="iso-greyscale-strip-chips">
        <!-- 9 ISO Grey Scale chips -->
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; margin-top:0.85rem; margin-bottom:0.35rem;">
        <div style="font-size:0.75rem; font-weight:700; color:#1e293b;">
          Part B: Adjacent Fabric Staining (ISO 105-A03)
        </div>
        <span style="font-size:0.65rem; background:#dcfce7; color:#15803d; font-weight:700; padding:2px 8px; border-radius:10px; border:1px solid #bbf7d0;">
          Auto-Filled Parameters Active
        </span>
      </div>
      <div id="multifibre-staining-inputs">
        <!-- 6 Fiber Selectors (Auto-filled) -->
      </div>
    `;

    // Render ISO Grey Scale Chips for Part A
    const chipContainer = $('iso-greyscale-strip-chips');
    window.LAB_STANDARDS.isoGreyScale.forEach(item => {
      const chip = document.createElement('div');
      chip.className = `iso-grade-chip ${state.step7.selectedChangeGrade === item.grade ? 'selected' : ''}`;
      chip.innerHTML = `
        <div class="grey-contrast-pair">
          <div class="grey-half-reference"></div>
          <div class="grey-half-test" style="background-color: rgb(${item.contrastTone}, ${item.contrastTone}, ${item.contrastTone});"></div>
        </div>
        <div class="grade-text">${item.grade}</div>
        <div class="delta-e-text">ΔE ${item.deltaE}</div>
      `;

      chip.onclick = () => {
        state.step7.selectedChangeGrade = item.grade;
        renderSlide7();
        updateStepLockState();
      };

      chipContainer.appendChild(chip);
    });

    // Render Multifibre Table (Auto-filled parameters)
    const stainContainer = $('multifibre-staining-inputs');
    const fibers = window.LAB_STANDARDS.multifibreStrips;
    let tableHtml = `<table class="data-table-iso"><thead><tr><th>Fibre</th><th>Auto-Filled Grade (ISO 105-A03)</th><th>Status</th></tr></thead><tbody>`;
    
    fibers.forEach(f => {
      const val = state.step7.selectedStaining[f.id] || expectedStains[f.id] || '5';
      tableHtml += `
        <tr>
          <td><strong>${f.name}</strong> (${f.code})</td>
          <td>
            <select class="field-select stain-select" data-fiber="${f.id}" style="padding:0.25rem 0.4rem; font-size:0.75rem; background:#f8fafc; font-weight:600;">
              <option value="5" ${val === '5' ? 'selected' : ''}>Grade 5 (No staining)</option>
              <option value="4-5" ${val === '4-5' ? 'selected' : ''}>Grade 4-5</option>
              <option value="4" ${val === '4' ? 'selected' : ''}>Grade 4 (Slight)</option>
              <option value="3-4" ${val === '3-4' ? 'selected' : ''}>Grade 3-4</option>
              <option value="3" ${val === '3' ? 'selected' : ''}>Grade 3 (Noticeable)</option>
              <option value="2-3" ${val === '2-3' ? 'selected' : ''}>Grade 2-3</option>
              <option value="2" ${val === '2' ? 'selected' : ''}>Grade 2 (Heavy)</option>
              <option value="1-2" ${val === '1-2' ? 'selected' : ''}>Grade 1-2</option>
              <option value="1" ${val === '1' ? 'selected' : ''}>Grade 1 (Severe)</option>
            </select>
          </td>
          <td>
            <span style="font-size:0.68rem; color:#16a34a; font-weight:700;">&#10003; Calibrated</span>
          </td>
        </tr>
      `;
    });
    tableHtml += `</tbody></table>`;
    stainContainer.innerHTML = tableHtml;

    stainContainer.querySelectorAll('.stain-select').forEach(sel => {
      sel.onchange = (e) => {
        state.step7.selectedStaining[e.target.dataset.fiber] = e.target.value;
        renderSlide7();
      };
    });

    const grade = state.step7.selectedChangeGrade || expectedGrade;
    const isPass = parseFloat(grade) >= 3.5 || grade.includes('4') || grade.includes('5');

    updateTelemetry(
      "Colour Fastness Evaluation",
      "ISO 105-A02",
      state.step7.selectedChangeGrade ? `Grade ${state.step7.selectedChangeGrade}` : "Awaiting Part A Selection",
      state.step7.selectedChangeGrade 
        ? (isPass ? "COMPLIANT (PASS) for Footwear Upper & Lining application" : "NON-COMPLIANT (FAIL): Exceeds allowable bleeding tolerance")
        : "Click on matching ISO 105-A02 chip to grade leather colour change",
      isPass && state.step7.selectedChangeGrade !== null
    );
  }

  // ==========================================
  // SLIDE 8: Comprehensive Test Results, Grade Meaning & Certificate
  // ==========================================
  function renderSlide8() {
    const spec = getSpecimen();
    const isAcid = state.solutionType === 'acidic';
    const bench = $('workbench-render-area');
    const sopText = $('sop-text-content');
    const sopAction = $('sop-action-content');
    const controls = $('step-controls-area');

    const expectedGrade = isAcid ? spec.expectedAcid.changeGrade : spec.expectedAlkaline.changeGrade;
    const grade = state.step7.selectedChangeGrade || expectedGrade;
    const isPass = parseFloat(grade) >= 3.5 || grade.includes('4') || grade.includes('5');

    const stainCA = state.step7.selectedStaining.CA || (isAcid ? spec.expectedAcid.staining.CA : spec.expectedAlkaline.staining.CA);
    const stainCO = state.step7.selectedStaining.CO || (isAcid ? spec.expectedAcid.staining.CO : spec.expectedAlkaline.staining.CO);
    const stainPA = state.step7.selectedStaining.PA || (isAcid ? spec.expectedAcid.staining.PA : spec.expectedAlkaline.staining.PA);
    const stainPES = state.step7.selectedStaining.PES || (isAcid ? spec.expectedAcid.staining.PES : spec.expectedAlkaline.staining.PES);
    const stainPAC = state.step7.selectedStaining.PAC || (isAcid ? spec.expectedAcid.staining.PAC : spec.expectedAlkaline.staining.PAC);
    const stainWO = state.step7.selectedStaining.WO || (isAcid ? spec.expectedAcid.staining.WO : spec.expectedAlkaline.staining.WO);

    // Get meaning of the observed grade from the ISO scale
    const gradeItem = window.LAB_STANDARDS.isoGreyScale.find(g => g.grade === grade) || window.LAB_STANDARDS.isoGreyScale[2];

    if (sopText) {
      sopText.innerHTML = `
      Review the consolidated experimental results, official laboratory certificate, and technical engineering interpretations.
      Compare the measured <strong>Colour Change Grade (${grade})</strong> and <strong>Multifibre Staining Ratings</strong> against standard footwear commercial tolerances.
    `;
    }

    if (sopAction) {
      sopAction.textContent = "Laboratory Investigation Complete. Experiment results and compliance analysis certified.";
    }

    // Render Full Certificate and Meaning Breakdown
    bench.innerHTML = `
      <div style="display:flex; flex-direction:column; gap:0.85rem; width:100%; max-width:760px; overflow-y:auto; max-height:480px; padding-right:6px;">
        
        <!-- Official Test Certificate -->
        <div class="final-results-certificate" style="margin-top:0;">
          <div class="cert-header">
            <div class="cert-title">Official Laboratory Test Certificate</div>
            <div class="cert-subtitle">Colour Fastness to Artificial Perspiration &bull; ISO 11641 / SATRA TM426</div>
          </div>

          <div class="cert-meta-grid">
            <div><strong>Specimen Name:</strong> ${spec.name}</div>
            <div><strong>Footwear Classification:</strong> ${spec.category}</div>
            <div><strong>Tannage & Finish:</strong> ${spec.tannage} (${spec.finish})</div>
            <div><strong>Testing Medium:</strong> Artificial Sweat (${state.solutionType.toUpperCase()} pH ${isAcid ? '5.5 ± 0.2' : '8.0 ± 0.1'})</div>
            <div><strong>Mechanical Clamping:</strong> 12.5 ± 0.9 kPa (4.50 kg load)</div>
            <div><strong>Thermal Incubation:</strong> 37.0 °C ± 2.0 °C for 4.0 Hours</div>
          </div>

          <table class="data-table-iso" style="margin-bottom:0.75rem;">
            <thead>
              <tr>
                <th>Test Parameter</th>
                <th>Observed Rating</th>
                <th>Standard Reference</th>
                <th>Footwear Acceptance Criteria</th>
                <th>Result Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Leather Colour Change</strong></td>
                <td><strong style="color:#0969da; font-size:0.9rem;">Grade ${grade}</strong></td>
                <td>ISO 105-A02 (Colour Change)</td>
                <td>Min Grade 3-4 (Uppers) / Min Grade 4 (Linings)</td>
                <td><strong style="color:${isPass ? '#15803d' : '#cf222e'};">${isPass ? 'PASS' : 'FAIL'}</strong></td>
              </tr>
              <tr>
                <td>Staining on Acetate (CA)</td>
                <td>Grade ${stainCA}</td>
                <td>ISO 105-A03</td>
                <td>Min Grade 3-4</td>
                <td><span style="color:#15803d;">Compliant</span></td>
              </tr>
              <tr>
                <td>Staining on Cotton (CO)</td>
                <td>Grade ${stainCO}</td>
                <td>ISO 105-A03</td>
                <td>Min Grade 3-4 (Critical for Socks)</td>
                <td><span style="color:${parseFloat(stainCO) >= 3 ? '#15803d' : '#cf222e'};">${parseFloat(stainCO) >= 3 ? 'Compliant' : 'Non-Compliant'}</span></td>
              </tr>
              <tr>
                <td>Staining on Polyamide (PA)</td>
                <td>Grade ${stainPA}</td>
                <td>ISO 105-A03</td>
                <td>Min Grade 3-4 (Nylon Stockings)</td>
                <td><span style="color:${parseFloat(stainPA) >= 3 ? '#15803d' : '#cf222e'};">${parseFloat(stainPA) >= 3 ? 'Compliant' : 'High Dye Bleed'}</span></td>
              </tr>
              <tr>
                <td>Staining on Polyester (PES)</td>
                <td>Grade ${stainPES}</td>
                <td>ISO 105-A03</td>
                <td>Min Grade 4</td>
                <td><span style="color:#15803d;">Compliant</span></td>
              </tr>
              <tr>
                <td>Staining on Acrylic (PAC)</td>
                <td>Grade ${stainPAC}</td>
                <td>ISO 105-A03</td>
                <td>Min Grade 4</td>
                <td><span style="color:#15803d;">Compliant</span></td>
              </tr>
              <tr>
                <td>Staining on Wool (WO)</td>
                <td>Grade ${stainWO}</td>
                <td>ISO 105-A03</td>
                <td>Min Grade 3-4</td>
                <td><span style="color:#15803d;">Compliant</span></td>
              </tr>
            </tbody>
          </table>

          <div class="verdict-banner-box ${isPass ? 'verdict-pass' : 'verdict-fail'}">
            COMPLIANCE VERDICT: ${isPass ? 'COMPLIANT (PASS) - SUITABLE FOR COMMERCIAL FOOTWEAR' : 'NON-COMPLIANT (FAIL) - EXCESSIVE BLEEDING RISK'}
          </div>
        </div>

        <!-- Grade Meaning & Footwear Engineering Analysis -->
        <div style="background:#ffffff; border:1px solid #cbd5e1; border-radius:2px; padding:0.85rem; font-size:0.75rem;">
          <div style="font-weight:700; color:#0f172a; text-transform:uppercase; margin-bottom:0.4rem; font-size:0.78rem; border-bottom:1px solid #e2e8f0; padding-bottom:0.25rem;">
            What the Observed Ratings Mean in Footwear Engineering:
          </div>
          
          <ul style="padding-left:1.2rem; display:flex; flex-direction:column; gap:0.35rem; color:#334155;">
            <li>
              <strong>Leather Colour Change (Grade ${grade}):</strong> ${gradeItem.meaning}. 
              ${isPass ? 'The dyestuff-collagen ionic bonds resist hydrolytic cleavage under perspiration.' : 'The dye fixation is inadequate, leading to noticeable fading and shade alteration during active foot wear.'}
            </li>
            <li>
              <strong>Critical Sock Staining (Cotton: Grade ${stainCO} &amp; Nylon: Grade ${stainPA}):</strong> 
              ${parseFloat(stainCO) >= 3.5 
                ? 'Minimal dye migration observed. Wearer socks and hosiery will remain clean with zero contact discoloration.' 
                : 'Significant dye bleeding into cellulose and polyamide fibres. High customer return risk due to stained socks and skin contact irritation.'}
            </li>
            <li>
              <strong>Perspiration Chemistry Impact:</strong> Tested under <strong>${state.solutionType.toUpperCase()} sweat (pH ${isAcid ? '5.5' : '8.0'})</strong>. 
              ${isAcid 
                ? 'Acid perspiration simulates fresh athletic sweat. Acidic hydrolysis did not destabilize the tanning matrix.' 
                : 'Alkaline perspiration replicates decomposed urea-ammonia buildup inside closed footwear. Alkaline conditions test the resistance of vegetable tannins and anionic dyes against deprotonation.'}
            </li>
          </ul>
        </div>

      </div>
    `;

    controls.innerHTML = `
      <button id="btn-restart-exp" class="btn-action-primary">
        Test Another Leather Sample
      </button>
    `;

    $('btn-restart-exp').onclick = () => {
      goToSlide(1);
    };

    updateTelemetry(
      "Final Compliance Verdict",
      "ISO 11641 Status",
      isPass ? "PASS (Certified)" : "FAIL (Non-Compliant)",
      isPass ? "Full commercial footwear clearance granted" : "Requires dye re-fixation and topcoat improvement",
      isPass
    );
  }

  // Telemetry Display Helper
  function updateTelemetry(label, unit, value, status, isOk) {
    $('telemetry-label').textContent = label;
    $('telemetry-unit').textContent = unit;
    $('telemetry-value-display').textContent = value;
    const stEl = $('telemetry-status-display');
    stEl.textContent = status;
    stEl.className = `readout-status-line ${isOk ? 'ok' : 'pending'}`;
  }

  // Initialization & Event Binding
  function init() {
    // Leather specimen selection
    const sampleSelect = $('select-leather-sample');
    if (sampleSelect) {
      sampleSelect.onchange = (e) => {
        state.specimenId = e.target.value;
        goToSlide(state.currentSlide);
      };
    }

    // Solution toggle (Acidic vs Alkaline)
    $('toggle-acidic').onclick = () => {
      $('toggle-acidic').classList.add('selected');
      $('toggle-alkaline').classList.remove('selected');
      state.solutionType = 'acidic';
      state.step2.currentPH = 6.80;
      goToSlide(state.currentSlide);
    };

    $('toggle-alkaline').onclick = () => {
      $('toggle-alkaline').classList.add('selected');
      $('toggle-acidic').classList.remove('selected');
      state.solutionType = 'alkaline';
      state.step2.currentPH = 7.40;
      goToSlide(state.currentSlide);
    };

    // Navigation Buttons
    const btnNext = $('btn-slide-next');
    if (btnNext) {
      btnNext.onclick = () => {
        if (state.currentSlide < 8) {
          if (isStepCompleted(state.currentSlide)) {
            state.maxUnlockedSlide = Math.max(state.maxUnlockedSlide, state.currentSlide + 1);
            goToSlide(state.currentSlide + 1);
          } else {
            alert("Kripya pehle is step ki required actions poori karein, fir 'Next Step' par click karein.");
          }
        }
      };
    }

    const btnPrev = $('btn-slide-prev');
    if (btnPrev) {
      btnPrev.onclick = () => {
        if (state.currentSlide > 1) {
          goToSlide(state.currentSlide - 1);
        }
      };
    }

    // Progress strip step clicks
    document.querySelectorAll('.progress-step').forEach(stepEl => {
      stepEl.onclick = () => {
        const target = parseInt(stepEl.dataset.step);
        if (target <= state.maxUnlockedSlide) {
          goToSlide(target);
        } else {
          alert("Please complete the current laboratory step before proceeding to this step.");
        }
      };
    });

    // Reset Lab
    $('btn-deck-reset').onclick = () => {
      if (confirm("Reset the entire experiment to Step 1?")) {
        state.currentSlide = 1;
        state.maxUnlockedSlide = 1;
        state.step1.stitched = false;
        state.step2.initialTareWeight = '24.385';
        state.step2.balanceTared = false;
        state.step2.weighStage = 0;
        state.step2.reagentsWeighed = false;
        state.step2.currentPH = (state.solutionType === 'acidic' ? 6.80 : 7.40);
        state.step2.phCalibrated = false;
        state.step3.immersed = false;
        state.step3.pressedCount = 0;
        state.step3.dwellProgress = 0;
        state.step3.dwellComplete = false;
        state.step4.platesInserted = false;
        state.step4.weightApplied = false;
        state.step4.screwsTightened = 0;
        state.step4.nutLeftLocked = false;
        state.step4.nutRightLocked = false;
        state.step4.weightRemoved = false;
        state.step4.locked = false;
        state.step5.ovenLoaded = false;
        state.step5.ovenRunning = false;
        state.step5.cycleProgress = 0;
        state.step5.cycleComplete = false;
        state.step6.unfolded = false;
        state.step6.conditioned = false;
        state.step7.selectedChangeGrade = null;
        goToSlide(1);
      }
    };

    // Initial slide render
    goToSlide(1);
  }

  // Auto-init on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
