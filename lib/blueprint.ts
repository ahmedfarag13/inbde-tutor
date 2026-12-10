// Official INBDE blueprint (JCNDE 2026 Candidate Guide, verified 2026-12-10)
// 500 items over 2 days. Day 1: 3 x 100 standalone + 60 case items (105 min each section).
// Day 2: 2 x 70 case items (105 min each). Criterion-referenced, scale 49-99, pass = 75.

export const EXAM_FACTS = {
  totalItems: 500,
  passScale: 75,
  scaleRange: "49-99",
  minutesPerSection: 105,
  day1: [
    { label: "Section 1", items: 100, kind: "standalone" },
    { label: "Section 2", items: 100, kind: "standalone" },
    { label: "Section 3", items: 100, kind: "standalone" },
    { label: "Section 4", items: 60, kind: "case" },
  ],
  day2: [
    { label: "Section 5", items: 70, kind: "case" },
    { label: "Section 6", items: 70, kind: "case" },
  ],
  source: "JCNDE INBDE 2026 Candidate Guide",
} as const;

export type FK = "FK1" | "FK2" | "FK3" | "FK4" | "FK5" | "FK6" | "FK7" | "FK8" | "FK9" | "FK10";
export type CC = "DTP" | "OHM" | "PP";

export const FK_AREAS: { id: FK; name: string; weight: number }[] = [
  { id: "FK1", name: "Molecular, cellular & systems biology", weight: 12 },
  { id: "FK2", name: "Physics & chemistry of normal biology and disease", weight: 7 },
  { id: "FK3", name: "Physics & chemistry of dental technologies & materials", weight: 8 },
  { id: "FK4", name: "Genetic, congenital & developmental conditions", weight: 11 },
  { id: "FK5", name: "Immune & non-immune host defense", weight: 9 },
  { id: "FK6", name: "General & disease-specific pathology", weight: 12 },
  { id: "FK7", name: "Microbiology in health & disease", weight: 11 },
  { id: "FK8", name: "Pharmacology", weight: 11 },
  { id: "FK9", name: "Behavioral sciences, ethics & jurisprudence", weight: 11 },
  { id: "FK10", name: "Research methodology, analysis & informatics", weight: 10 },
];

export const CC_AREAS: { id: CC; name: string; weight: number }[] = [
  { id: "DTP", name: "Diagnosis & Treatment Planning", weight: 36 },
  { id: "OHM", name: "Oral Health Management", weight: 42 },
  { id: "PP", name: "Practice & Profession", weight: 22 },
];

export type Topic = {
  id: string;
  name: string;
  phase: 1 | 2 | 3;
  fk: FK[];
  cc: CC;
  keyPoints: string[];
};

export const PHASES = [
  { n: 1, name: "Foundations", desc: "Biomedical sciences" },
  { n: 2, name: "Dental sciences", desc: "Clinical dental disciplines" },
  { n: 3, name: "Integration", desc: "Cases, emergencies, ethics, research, infection control" },
  { n: 4, name: "Exam mode", desc: "Timed mixed blocks, mocks, weak-area drilling, final review" },
];

export const TOPICS: Topic[] = [
  // ---------- Phase 1: Foundations ----------
  { id: "ha-anatomy", name: "Head & neck anatomy", phase: 1, fk: ["FK1"], cc: "DTP", keyPoints: [
    "CN V: V1 ophthalmic (sensory), V2 maxillary (sensory), V3 mandibular (sensory + motor to muscles of mastication, mylohyoid, ant. belly digastric, tensor tympani, tensor veli palatini).",
    "IANB anesthetizes mandibular teeth, lip and chin on that side; lingual nerve often anesthetized with it; long buccal must be given separately for buccal molar soft tissue.",
    "Facial artery, maxillary artery (3 parts: mandibular, pterygoid, pterygopalatine) supply most oral structures; pterygoid plexus risk with PSA block = hematoma.",
    "Danger triangle: facial vein → superior ophthalmic vein → cavernous sinus (valveless spread); cavernous sinus thrombosis risk.",
    "Parotid = serous, Stensen duct opposite maxillary 2nd molar, CN IX parasympathetics via otic ganglion; submandibular = mixed (mostly serous), Wharton duct, most sialoliths; sublingual = mostly mucous.",
    "Bell's palsy = CN VII LMN lesion, whole hemiface incl. forehead; UMN (stroke) spares forehead.",
  ]},
  { id: "histo-embryo", name: "Oral histology & embryology", phase: 1, fk: ["FK1", "FK4"], cc: "DTP", keyPoints: [
    "Tooth development: bud → cap → bell → apposition → maturation; enamel from ectoderm (ameloblasts), dentin/pulp/cementum/PDL from neural crest ectomesenchyme.",
    "Hertwig epithelial root sheath shapes the root; rests of Malassez = remnants (source of radicular cysts). Rests of Serres (dental lamina) → OKC/gingival cysts.",
    "Enamel: 96% hydroxyapatite, no regeneration; dentin tubules carry fluid (hydrodynamic theory of sensitivity).",
    "Pharyngeal arches: 1st (CN V, Meckel's cartilage, muscles of mastication), 2nd (CN VII, facial expression, stapes), 3rd (CN IX), 4th/6th (CN X).",
    "Cleft lip = failure of medial nasal + maxillary process fusion; cleft palate = failure of palatal shelves fusion.",
    "Gingival epithelium: oral = keratinized; sulcular = nonkeratinized; junctional epithelium attaches by hemidesmosomes.",
  ]},
  { id: "physiology", name: "Physiology", phase: 1, fk: ["FK1", "FK2"], cc: "DTP", keyPoints: [
    "Blood flow: RA → tricuspid → RV → pulmonary valve → lungs → LA → mitral → LV → aortic valve → aorta.",
    "BP = CO × TPR; CO = HR × SV. Baroreceptors (carotid sinus CN IX, aortic arch CN X) buffer acute changes.",
    "Normal adult vitals: HR 60–100, RR 12–20, BP <120/80. Stage 2 HTN ≥140/90; ≥180/110 → defer elective dental care.",
    "Action potential: Na+ influx depolarizes, K+ efflux repolarizes; local anesthetics block voltage-gated Na+ channels.",
    "Calcium homeostasis: PTH ↑ Ca (bone resorption, renal reabsorption, activates vit D); calcitonin ↓ Ca.",
    "Saliva: parasympathetic → watery high-volume; sympathetic → viscous low-volume; bicarbonate is the main buffer.",
  ]},
  { id: "biochem", name: "Biochemistry & nutrition", phase: 1, fk: ["FK2", "FK1"], cc: "DTP", keyPoints: [
    "Collagen: Gly-X-Y repeats; vitamin C needed for prolyl/lysyl hydroxylation → scurvy = bleeding gums, poor healing.",
    "Glycolysis (cytoplasm) → pyruvate; aerobic → TCA + ETC (mitochondria); anaerobic → lactate. Strep mutans ferments sugars → lactic acid.",
    "Fat-soluble vitamins A, D, E, K; vitamin K needed for factors II, VII, IX, X (warfarin antagonizes).",
    "Enzymes: competitive inhibitor ↑ Km, Vmax unchanged; noncompetitive ↓ Vmax, Km unchanged.",
    "Fluoride forms fluorapatite (more acid resistant), inhibits enolase in bacteria, promotes remineralization.",
    "Critical pH: enamel ~5.5, root/dentin ~6.2–6.7.",
  ]},
  { id: "micro", name: "Microbiology", phase: 1, fk: ["FK7"], cc: "OHM", keyPoints: [
    "Caries initiation: Streptococcus mutans; progression in dentin: Lactobacillus; root caries: Actinomyces.",
    "Periodontitis red complex: Porphyromonas gingivalis, Tannerella forsythia, Treponema denticola. Molar-incisor pattern: Aggregatibacter actinomycetemcomitans.",
    "Gram +: thick peptidoglycan, teichoic acid. Gram −: outer membrane with LPS (endotoxin).",
    "HSV-1: primary herpetic gingivostomatitis (children, gingiva + mucosa), recurrent herpes labialis; latent in trigeminal ganglion.",
    "HBV is the most infectious bloodborne pathogen after needlestick (~30% if HBeAg+), HCV ~1.8%, HIV ~0.3%.",
    "Candida albicans: dimorphic fungus; pseudomembranous form wipes off.",
  ]},
  { id: "immuno", name: "Immunology & host defense", phase: 1, fk: ["FK5"], cc: "DTP", keyPoints: [
    "Innate: neutrophils (first responders in gingival sulcus), macrophages, complement; adaptive: B cells (antibodies), T cells.",
    "IgA = secretory (saliva); IgG = most abundant, crosses placenta; IgM = first produced, pentamer; IgE = allergy/anaphylaxis.",
    "Hypersensitivity: I = IgE (anaphylaxis, latex), II = antibody vs cell (pemphigus, mucous membrane pemphigoid), III = immune complex (SLE), IV = T-cell delayed (contact stomatitis, lichenoid reactions).",
    "MHC I presents to CD8 T cells; MHC II presents to CD4 T cells.",
    "Neutrophil defects (e.g., Papillon-Lefèvre, leukocyte adhesion deficiency, Chediak-Higashi) → severe early periodontitis.",
    "HIV: CD4 <200 = AIDS; oral signs: candidiasis, hairy leukoplakia (EBV), Kaposi sarcoma, linear gingival erythema.",
  ]},
  { id: "gen-path", name: "General pathology", phase: 1, fk: ["FK6"], cc: "DTP", keyPoints: [
    "Cell injury: reversible (swelling) vs irreversible (necrosis). Apoptosis = programmed, no inflammation.",
    "Necrosis types: coagulative (infarct), liquefactive (abscess, brain), caseous (TB), fat (pancreas).",
    "Acute inflammation: neutrophils, vasodilation, ↑ permeability; chronic: lymphocytes, plasma cells, macrophages; granulomatous: epithelioid macrophages + giant cells.",
    "Healing: primary intention (clean edges) vs secondary (open wound, granulation tissue).",
    "Neoplasia: benign (well-circumscribed, no metastasis) vs malignant; carcinoma spreads via lymphatics, sarcoma via blood.",
    "Hyperplasia = ↑ cell number; hypertrophy = ↑ cell size; metaplasia = one adult type replaced by another; dysplasia = disordered growth (premalignant).",
  ]},
  { id: "pharm-core", name: "Pharmacology: principles, anesthetics & analgesics", phase: 1, fk: ["FK8"], cc: "OHM", keyPoints: [
    "Local anesthetics: amides (lidocaine, articaine, mepivacaine, prilocaine, bupivacaine) metabolized in liver (articaine mostly in plasma); esters by plasma cholinesterase (PABA allergy).",
    "Max doses (healthy adult): lidocaine w/ epi 7 mg/kg (max 500 mg), articaine 7 mg/kg, mepivacaine 6.6 mg/kg; one 1.8 mL cartridge of 2% = 36 mg.",
    "Low pKa → faster onset; inflamed tissue (acidic) → less un-ionized drug → poor anesthesia.",
    "Prilocaine/articaine high doses → methemoglobinemia. Bupivacaine = long-acting.",
    "NSAIDs inhibit COX → ↓ prostaglandins; ibuprofen 400–600 mg; ibuprofen + acetaminophen beats opioids for dental pain. Acetaminophen max 4 g/day (hepatotoxic).",
    "Opioid overdose: miosis, respiratory depression → naloxone.",
  ]},
  { id: "pharm-abx", name: "Antimicrobials & prophylaxis", phase: 1, fk: ["FK8", "FK7"], cc: "OHM", keyPoints: [
    "Penicillins/cephalosporins inhibit cell wall synthesis (bactericidal). Amoxicillin = first-line for odontogenic infections.",
    "Clindamycin: 50S, can cause C. difficile colitis; no longer recommended for endocarditis prophylaxis (AHA 2021).",
    "Endocarditis prophylaxis (AHA): prosthetic valve, prior infective endocarditis, certain congenital heart disease, cardiac transplant with valvulopathy. Amoxicillin 2 g PO 30–60 min before; PCN allergy: azithromycin/clarithromycin 500 mg or doxycycline 100 mg.",
    "Metronidazole: anaerobes, disulfiram reaction with alcohol. Tetracyclines: tooth discoloration in children/pregnancy, chelate calcium.",
    "Antifungals: nystatin, clotrimazole (topical), fluconazole (systemic, CYP inhibitor). Acyclovir/valacyclovir for HSV.",
    "Macrolides (erythromycin, clarithromycin) inhibit CYP3A4 → drug interactions (statins, etc.).",
  ]},
  { id: "pharm-systemic", name: "Systemic drugs & dental implications", phase: 1, fk: ["FK8", "FK6"], cc: "DTP", keyPoints: [
    "Warfarin: check INR within 24 h; most extractions OK if INR ≤3.5 with local hemostasis. DOACs (apixaban, rivaroxaban, dabigatran) usually continued.",
    "Antiresorptives (bisphosphonates, denosumab) → MRONJ risk; IV > oral; exposed bone >8 weeks.",
    "Gingival overgrowth drugs: phenytoin, cyclosporine, calcium channel blockers (nifedipine, amlodipine).",
    "Xerostomia drugs: anticholinergics, antihistamines, TCAs, diuretics.",
    "Nonselective β-blockers + epinephrine → hypertension with reflex bradycardia; limit epi.",
    "Epinephrine cardiac dose: 0.04 mg max (~2 cartridges 1:100,000) for significant cardiovascular disease.",
  ]},
  { id: "genetics", name: "Genetic & developmental conditions", phase: 1, fk: ["FK4"], cc: "DTP", keyPoints: [
    "Amelogenesis imperfecta = enamel only; dentinogenesis imperfecta = opalescent teeth, bulbous crowns, obliterated pulps (with osteogenesis imperfecta in type I).",
    "Dentin dysplasia type I = 'rootless teeth'. Regional odontodysplasia = 'ghost teeth'.",
    "Ectodermal dysplasia (X-linked hypohidrotic): hypodontia, conical teeth, sparse hair, no sweating.",
    "Cleidocranial dysplasia: supernumerary teeth, delayed eruption, absent clavicles (RUNX2).",
    "Down syndrome: macroglossia, early severe periodontitis, hypodontia, delayed eruption, cardiac defects.",
    "Gardner syndrome: osteomas, supernumerary teeth, intestinal polyps (malignant transformation).",
  ]},
  // ---------- Phase 2: Dental sciences ----------
  { id: "dental-anatomy", name: "Dental anatomy & numbering", phase: 2, fk: ["FK1"], cc: "DTP", keyPoints: [
    "Universal: 1–32 permanent (start UR third molar), A–T primary. FDI: two digits, quadrant first (1–4 permanent, 5–8 primary). Palmer: quadrant brackets.",
    "Maxillary 1st molar: 3 roots (MB, DB, palatal), cusp of Carabelli, oblique ridge, often MB2 canal.",
    "Mandibular 1st molar: 2 roots (M, D), 5 cusps; mandibular 2nd premolar may have 3 cusps (Y groove).",
    "Maxillary 1st premolar: usually 2 roots (buccal, palatal), mesial concavity on crown.",
    "Eruption: permanent mand. central incisor and 1st molar ~6 y; canines ~9–12 y; 2nd molars ~12 y.",
    "Primary teeth: thinner enamel, larger pulp horns (esp. mesiobuccal), flared roots.",
  ]},
  { id: "occlusion", name: "Occlusion & TMJ", phase: 2, fk: ["FK1"], cc: "OHM", keyPoints: [
    "Centric relation = condyles in most anterosuperior position against articular eminence; reproducible, independent of teeth. MIP/CO = maximum intercuspation.",
    "Canine guidance vs group function in lateral excursion; working side vs nonworking (balancing) side.",
    "TMJ: articular disc between condyle and fossa; lateral pterygoid inserts on disc/condyle neck.",
    "Anterior disc displacement with reduction = click; without reduction = closed lock, limited opening.",
    "Bennett movement = lateral shift of the mandible during lateral excursion.",
    "Muscles: elevators (masseter, temporalis, medial pterygoid); depressor/protrusion (lateral pterygoid).",
  ]},
  { id: "oral-path-1", name: "Oral pathology I: white/red lesions & cancer", phase: 2, fk: ["FK6"], cc: "DTP", keyPoints: [
    "Leukoplakia = clinical white patch that can't be wiped off or diagnosed as anything else; biopsy needed.",
    "Erythroplakia = red patch; highest malignant risk of all oral premalignant lesions (most show dysplasia/carcinoma).",
    "OSCC most common sites: lateral/ventral tongue and floor of mouth. Risk: tobacco, alcohol (synergistic), HPV-16 (oropharynx).",
    "TNM: T = primary tumor size, N = regional lymph nodes, M = distant metastasis.",
    "Lichen planus: Wickham striae, bilateral buccal mucosa, T-cell mediated; erosive form needs follow-up.",
    "Candidiasis types: pseudomembranous (wipes off), erythematous (atrophic), hyperplastic (does not wipe off), angular cheilitis, denture stomatitis.",
  ]},
  { id: "oral-path-2", name: "Oral pathology II: cysts, tumors & bone", phase: 2, fk: ["FK6", "FK4"], cc: "DTP", keyPoints: [
    "Radicular (periapical) cyst: most common odontogenic cyst, non-vital tooth, from rests of Malassez.",
    "Dentigerous cyst: around crown of unerupted tooth, attached at CEJ (often mandibular 3rd molar).",
    "OKC: high recurrence, parakeratinized corrugated lining; multiple OKCs = nevoid basal cell carcinoma (Gorlin) syndrome.",
    "Ameloblastoma: most common clinically significant odontogenic tumor, posterior mandible, multilocular 'soap bubble'. Odontoma: most common odontogenic tumor overall.",
    "Central giant cell granuloma: anterior mandible, young females; look-alike in hyperparathyroidism (brown tumor).",
    "Periapical cemento-osseous dysplasia: vital mandibular anterior teeth, Black women; no treatment.",
  ]},
  { id: "oral-path-3", name: "Oral pathology III: ulcers, infections & salivary", phase: 2, fk: ["FK6", "FK5", "FK7"], cc: "DTP", keyPoints: [
    "Recurrent aphthous ulcers: nonkeratinized mucosa (labial/buccal); recurrent herpes: keratinized (hard palate, attached gingiva, lip vermilion).",
    "Pemphigus vulgaris: antibodies vs desmoglein 3, intraepithelial (suprabasilar) split, positive Nikolsky, can be fatal.",
    "Mucous membrane pemphigoid: subepithelial split, desquamative gingivitis, ocular scarring risk.",
    "Mucocele: lower lip, from minor salivary duct trauma (extravasation). Ranula: floor of mouth, sublingual gland.",
    "Pleomorphic adenoma = most common salivary tumor (parotid). Mucoepidermoid carcinoma = most common malignant salivary tumor.",
    "Sjögren: dry mouth + dry eyes, anti-SS-A/SS-B, ↑ lymphoma risk.",
  ]},
  { id: "radiology", name: "Radiology & radiation safety", phase: 2, fk: ["FK2", "FK3"], cc: "DTP", keyPoints: [
    "ALARA/ALADA. Rectangular collimation reduces dose most (~up to 5x vs round). Use fastest receptor (F-speed film or digital).",
    "SLOB rule (same lingual, opposite buccal) for buccal/lingual object localization.",
    "Radiolucent = less dense (dark); radiopaque = dense (white). Elongation = too little vertical angle; foreshortening = too much.",
    "Cone cut = beam not centered on receptor. Overlap = incorrect horizontal angulation.",
    "Panoramic ghost images appear on opposite side, higher and blurred. Patient too far forward → anterior teeth narrow; chin down → 'smile'.",
    "Most radiosensitive tissues: rapidly dividing (bone marrow, gonads); thyroid shielding when it doesn't interfere.",
  ]},
  { id: "materials", name: "Dental materials", phase: 2, fk: ["FK3"], cc: "OHM", keyPoints: [
    "Amalgam: high-copper eliminates γ2 phase (weakest, most corrodible); creep and corrosion; condense quickly.",
    "Composite: polymerization shrinkage → C-factor (bonded/unbonded surfaces); high C-factor (Class I) = more stress; incremental placement ≤2 mm.",
    "Glass ionomer: chemical bond to tooth (carboxyl to calcium), fluoride release, CTE close to tooth.",
    "Gypsum: type I impression plaster → type IV/V die stone; ↑ water/powder ratio → weaker.",
    "Impression materials: polyether (stiff, hydrophilic), PVS (most dimensionally stable, pour delayed), alginate (pour within ~10 min: syneresis/imbibition).",
    "Zirconia: highest strength ceramic; lithium disilicate: esthetic + strong, etchable with HF.",
  ]},
  { id: "perio", name: "Periodontics", phase: 2, fk: ["FK5", "FK7"], cc: "OHM", keyPoints: [
    "2017 classification: Stage (I–IV) = severity & complexity (CAL, bone loss, tooth loss); Grade (A–C) = rate of progression & risk (bone loss/age, smoking, diabetes).",
    "Grade modifiers: smoking ≥10 cig/day or HbA1c ≥7% → Grade C.",
    "Gingivitis = no attachment loss, reversible. Periodontitis = CAL with bone loss.",
    "CAL = probing depth + recession (or PD − distance from gingival margin to CEJ if margin coronal).",
    "Furcation (Glickman): I incipient, II partial (cul-de-sac), III through-and-through, IV visible through-and-through.",
    "NUG: punched-out papillae, pain, bleeding, fetid odor; stress, smoking, immunosuppression.",
  ]},
  { id: "endo", name: "Endodontics", phase: 2, fk: ["FK6", "FK1"], cc: "OHM", keyPoints: [
    "Pulpal dx: normal, reversible pulpitis (short sharp pain to cold, resolves), symptomatic irreversible (lingering pain), asymptomatic irreversible, necrosis.",
    "Apical dx: normal, symptomatic apical periodontitis (percussion pain), asymptomatic apical periodontitis (radiolucency), acute/chronic apical abscess.",
    "Cold test = pulp vitality (sensibility); percussion/palpation = periapical status. EPT tests nerve, not blood supply.",
    "NaOCl irrigant dissolves organic tissue; EDTA removes smear layer; chlorhexidine + NaOCl = brown precipitate.",
    "Mandibular incisors often 2 canals; MB2 in maxillary 1st molar; C-shaped canals in mandibular 2nd molars.",
    "Vital pulp therapy: indirect pulp cap, direct pulp cap (MTA/calcium silicate), pulpotomy.",
  ]},
  { id: "prostho-fixed", name: "Fixed prosthodontics", phase: 2, fk: ["FK3"], cc: "OHM", keyPoints: [
    "Ante's law: abutment root surface area ≥ that of teeth replaced.",
    "Retention/resistance: taper ~6° total occlusal convergence ideal, longer walls, grooves/boxes add resistance.",
    "Ferrule: ≥1.5–2 mm of sound tooth structure above margin for endodontically treated teeth.",
    "Margins: chamfer for metal/zirconia; shoulder for all-ceramic/PFM porcelain margin.",
    "Biologic width (supracrestal tissue attachment) ~2 mm; violation → inflammation, bone loss.",
    "Crown-root ratio ideally 2:3; minimum 1:1 for abutments.",
  ]},
  { id: "prostho-removable", name: "Removable prosthodontics & implants", phase: 2, fk: ["FK3", "FK1"], cc: "OHM", keyPoints: [
    "Kennedy class I = bilateral distal extension, II = unilateral distal extension, III = bounded, IV = single bounded anterior across midline. Applegate rule: class determined after extractions; most posterior area determines class.",
    "Major connector: lingual bar needs ≥8 mm from gingival margin to floor of mouth; otherwise lingual plate.",
    "Complete dentures: VDO too high → TMJ/muscle pain, clicking teeth; too low → angular cheilitis, collapsed face.",
    "Primary stress-bearing: maxilla = residual ridge (palate secondary); mandible = buccal shelf.",
    "Implants: osseointegration; ≥1.5 mm from tooth, ≥3 mm between implants; peri-implantitis = bone loss + inflammation.",
    "Denture stomatitis: Candida; treat with antifungal, remove denture at night, clean denture.",
  ]},
  { id: "operative", name: "Operative dentistry & cariology", phase: 2, fk: ["FK7", "FK3"], cc: "OHM", keyPoints: [
    "Caries risk assessment (CAMBRA) drives prevention: fluoride varnish, sealants, diet, xylitol, chlorhexidine.",
    "Black's classes: I pits/fissures, II posterior proximal, III anterior proximal, IV anterior proximal + incisal, V cervical, VI cusp tips.",
    "Fluoride varnish 5% NaF (22,600 ppm); prescription toothpaste 1.1% NaF (5,000 ppm).",
    "Selective caries removal to firm/leathery dentin near pulp to avoid exposure.",
    "Enamel etch 30–40% phosphoric acid; total-etch vs self-etch adhesives; hybrid layer = resin + collagen.",
    "Arrested caries: dark, hard; active: soft, light brown.",
  ]},
  { id: "oms", name: "Oral surgery & local anesthesia technique", phase: 2, fk: ["FK1", "FK8", "FK6"], cc: "OHM", keyPoints: [
    "Fascial spaces: mandibular 2nd/3rd molar infections → submandibular (apices below mylohyoid); Ludwig angina = bilateral submandibular, sublingual, submental → airway emergency.",
    "Dry socket (alveolar osteitis): pain day 2–4, empty socket; risk factors smoking, OCs, mandibular 3rd molars. Treat with irrigation + dressing.",
    "Mesioangular = easiest impaction; distoangular = hardest (mandible).",
    "Oroantral communication: <2 mm heals; 2–6 mm figure-of-8 suture + sinus precautions; >7 mm flap closure.",
    "Incision & drainage + remove source (extraction/RCT) is key for abscess; antibiotics adjunct.",
    "Mandibular fracture most common site varies by mechanism: condyle and angle common; nerve paresthesia = IAN involvement.",
  ]},
  { id: "ortho", name: "Orthodontics & growth", phase: 2, fk: ["FK4", "FK1"], cc: "OHM", keyPoints: [
    "Angle class I: MB cusp of max 1st molar in buccal groove of mand. 1st molar; class II: distal mandibular molar; class III: mesial.",
    "SNA ~82° (maxilla), SNB ~80° (mandible), ANB ~2° (0–4 normal; >4 class II skeletal; <0 class III).",
    "Tipping = force on crown, center of rotation near apical third; bodily = couple + force.",
    "Pressure side → osteoclast resorption; tension side → osteoblast deposition.",
    "Maxillary expansion before midpalatal suture fuses (adolescence); headgear for class II growth modification.",
    "Space maintainers: band & loop (single posterior), lingual holding arch (bilateral mandibular), distal shoe (before 1st molar eruption).",
  ]},
  { id: "pedo", name: "Pediatric dentistry", phase: 2, fk: ["FK4", "FK9"], cc: "OHM", keyPoints: [
    "Fluoride supplementation depends on water F level and age; toothpaste: smear (<3 y), pea-size (3–6 y).",
    "Pulpotomy for vital carious exposure in primary molars (MTA/ferric sulfate); pulpectomy with resorbable paste (ZOE/iodoform).",
    "Avulsed primary tooth: do not replant. Avulsed permanent: replant immediately; store in milk/HBSS/saliva; splint 2 weeks (flexible).",
    "Early childhood caries: maxillary incisors first, mandibular incisors spared (tongue protection).",
    "Behavior: tell-show-do, positive reinforcement, distraction; voice control; protective stabilization needs informed consent.",
    "Frankl scale 1 (definitely negative) to 4 (definitely positive).",
  ]},
  // ---------- Phase 3: Integration ----------
  { id: "dx-tp", name: "Diagnosis, treatment planning & medically complex patients", phase: 3, fk: ["FK6", "FK8"], cc: "DTP", keyPoints: [
    "ASA I healthy, II mild systemic disease, III severe systemic disease, IV constant threat to life, V moribund, VI brain-dead donor.",
    "Treatment plan sequence: urgent/systemic → disease control → re-evaluation → definitive → maintenance.",
    "Diabetes: check glucose; appointment in morning after eating; hypoglycemia most common emergency risk.",
    "Hypertension: ≥180/110 defer elective treatment; recheck BP.",
    "Pregnancy: 2nd trimester best for elective treatment; supine hypotensive syndrome → tilt left lateral.",
    "Head & neck radiation: osteoradionecrosis risk; extractions ideally ≥2 weeks before radiation; fluoride trays for radiation caries.",
  ]},
  { id: "emergencies", name: "Medical emergencies", phase: 3, fk: ["FK8", "FK1"], cc: "OHM", keyPoints: [
    "Syncope (most common): supine/Trendelenburg, oxygen, ammonia inhalant.",
    "Anaphylaxis: epinephrine 0.3 mg IM (1:1,000) adult, 0.15 mg child; repeat every 5–15 min.",
    "Angina: nitroglycerin 0.4 mg SL up to 3 doses 5 min apart; no relief → treat as MI, aspirin 162–325 mg chewed, call EMS.",
    "Asthma: albuterol inhaler. Hypoglycemia (conscious): oral glucose; unconscious: IV dextrose or glucagon IM.",
    "Seizure: protect from injury, nothing in mouth; status epilepticus (>5 min) → midazolam.",
    "Adult CPR: 30:2, 100–120/min, depth 2–2.4 inches; AED as soon as available.",
  ]},
  { id: "behavior", name: "Behavioral science & patient management", phase: 3, fk: ["FK9"], cc: "PP", keyPoints: [
    "Dental anxiety management: tell-show-do, systematic desensitization (gradual exposure), relaxation, nitrous oxide.",
    "Motivational interviewing: open-ended questions, reflective listening, elicit patient's own reasons for change.",
    "Communication: use plain language, teach-back method to confirm understanding.",
    "Maslow hierarchy; health belief model (perceived susceptibility, severity, benefits, barriers).",
    "Classical conditioning (Pavlov) vs operant conditioning (Skinner: reinforcement/punishment).",
    "Cultural competence and interpreter use (professional interpreter, not family members, for consent).",
  ]},
  { id: "ethics", name: "Ethics & jurisprudence", phase: 3, fk: ["FK9"], cc: "PP", keyPoints: [
    "ADA principles: patient autonomy (self-determination, informed consent), nonmaleficence (do no harm), beneficence (do good), justice (fairness), veracity (truthfulness).",
    "Informed consent: diagnosis, nature of treatment, risks, benefits, alternatives (incl. no treatment), patient questions answered.",
    "Abandonment: dentist must give reasonable notice and help with continuity of care before ending relationship.",
    "Duty to report suspected child abuse; dentists are mandated reporters.",
    "HIPAA: Privacy Rule (PHI), minimum necessary, patients have right to access records.",
    "Malpractice requires duty, breach (dereliction), direct causation, damages (4 Ds).",
  ]},
  { id: "biostats", name: "Research methods & biostatistics", phase: 3, fk: ["FK10"], cc: "PP", keyPoints: [
    "Evidence hierarchy: systematic review/meta-analysis > RCT > cohort > case-control > case series > expert opinion.",
    "Sensitivity = TP/(TP+FN) (rules out: SnNout); specificity = TN/(TN+FP) (rules in: SpPin).",
    "PPV ↑ as prevalence ↑; NPV ↓ as prevalence ↑.",
    "Type I error (α) = false positive (reject true H0); Type II (β) = false negative; power = 1 − β.",
    "Cohort → relative risk; case-control → odds ratio. Incidence = new cases; prevalence = existing cases.",
    "Mean/median/mode; skewed data → median. Standard deviation = spread; ~68% within ±1 SD.",
  ]},
  { id: "infection", name: "Infection control & public health", phase: 3, fk: ["FK7", "FK10"], cc: "PP", keyPoints: [
    "Spaulding: critical (penetrate tissue/bone → sterilize), semicritical (contact mucosa → sterilize or high-level disinfect), noncritical (intact skin → low/intermediate disinfect).",
    "Steam autoclave 121 °C ~30 min (or 134 °C ~3–5 min); biological monitoring (spore test, Geobacillus stearothermophilus) weekly.",
    "Standard precautions for every patient; hand hygiene before/after gloves.",
    "Needlestick: wash with soap and water, report, post-exposure evaluation; HIV PEP ideally within 2 h, no later than 72 h.",
    "Community water fluoridation 0.7 ppm (US PHS 2015). DMFT index for caries; CPI for periodontal status.",
    "Dental unit waterlines: ≤500 CFU/mL heterotrophic bacteria (EPA drinking water standard).",
  ]},
];

export const TOPIC_BY_ID: Record<string, Topic> = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
export const FK_BY_ID = Object.fromEntries(FK_AREAS.map((f) => [f.id, f]));
export const CC_BY_ID = Object.fromEntries(CC_AREAS.map((c) => [c.id, c]));
