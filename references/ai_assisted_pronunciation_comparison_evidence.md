# AI-Assisted Pronunciation Comparison: Evidence Notes

The planned feature should use automated transcription only as a **parent-authorized word-match cue**, not an autonomous determination of articulation accuracy. Current evidence indicates potential for automated speech analysis in child speech applications, while noting the need for careful validation and the known difficulty of child automatic speech recognition relative to adult speech.

## Sources reviewed

1. McKechnie J, et al. *Automated speech analysis tools for children's speech: a systematic review*. International Journal of Speech-Language Pathology, 2018. The review reports promise for automated analysis and modification of children’s speech production, while supporting the need for evidence-led implementation. https://pubmed.ncbi.nlm.nih.gov/29996691/
2. Yeung G, et al. *On the difficulties of automatic speech recognition for kindergarten-aged children*. Interspeech, 2018. Child ASR has lagged behind adult performance and has specific methodological challenges. https://www.isca-archive.org/interspeech_2018/yeung18_interspeech.html
3. ASHA. *Telepractice*. Telepractice is the remote delivery of speech-language pathology services by qualified professionals. https://www.asha.org/practice-portal/professional-issues/telepractice/

## Product implication

SpeechBuddy will not represent transcription or string similarity as a verdict that a child produced a phoneme correctly. It can report whether a one-time AI transcription matched the expected word, state that this may miss distortions or subtle sound errors, retain nothing after the response, and direct uncertain cases to a qualified speech-language professional who can listen and model the target.
