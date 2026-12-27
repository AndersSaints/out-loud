"""Words with two readings that no rule can tell apart, line by line: (pattern, sounds, spelling for the voice, the lines where it is meant). The signs are those of speak.py."""
import re
LINES = [
 ('read', 'ɹˈɛd', 'red', 'a2-12/tb6 a2-12/ra0 a2-12/fm a2-12/ba2 a2-12/ba3 b2-02/ra11 b2-02/ba6 b2-04/ba4 b2-04/ba5 b2-05/lb5 b2-06/fm b2-06/ba12 b2-06/ba14 b2-07/x60 b2-09/ba9 b2-10/la20 b2-10/la21 b2-11/ba16 b2-12/ra8 c1-01/ra8 c1-01/ba33 c1-02/ra39 c1-02/wa2 c1-02/ba1 c1-03/ba1 c1-03/ba6 c1-04/ba0 c1-05/ba26 c1-05/ba38 c1-06/ba13 c1-07/ba1 c1-07/ba13 c1-07/ba15 c1-08/ba7 c1-08/ba14 c1-08/ba24 c1-08/ba25 c1-09/na0b c1-09/fb5 c1-10/la41 c1-10/ba5 c1-10/ba16 c1-11/ba2 c1-12/ba6 c2-01/lb28 c2-01/ba32 c2-01/ba35 c2-02/ba44 c2-03/ba28 c2-05/x52 c2-05/ba2 c2-05/ba37 c2-05/ra33 c2-06/nr1b c2-06/ba25 c2-07/fm c2-09/ra7 c2-09/ea1 c2-09/ba23 c2-10/lb34 c2-10/ba5 c2-11/ba15 c2-11/ba34 c2-12/tb2 c2-12/ba0'),
 ('(?<=Anna )read|(?<=I )read(?= it after)|(?<=We )read|(?<= he )read|(?<=have )read|(?<=down and )read', 'ɹˈɛd', 'red', 'b2-11/ba17 c1-05/ra13 c2-05/ba40 c2-06/ra3'),
 ("(?<=wouldn't )close", 'klˈOz', 'cloze', 'c2-02/wa2'), ('close', 'klˈOs', '', 'c1-01/ea2 a1-02/ba13'), ('close', 'klˈOz', 'cloze', 'a2-07/la14 b2-06/ba18 b2-08/la32 b2-08/ra3 c1-10/ra16 c2-01/ba4 c2-02/ba43 c2-04/da7a c2-08/la52'),
 ('use', 'jˈus', 'yoose', 'b1-07/eb7 b2-03/w67 b2-03/x67 b2-03/nb0b b2-03/wa1 b2-03/fa3 b2-03/ra9 b2-09/ra10 c1-03/nb0b c1-06/la32 c1-06/ra0 c1-06/ra1 c1-06/ea2 c1-09/fm c1-11/ra2 c2-04/ra0 c2-04/cb0 c2-06/ba23 c2-07/ra11 c2-08/lb39 c2-08/eb6 c2-12/ra11'),
 ('uses', 'jˈuzɪz', 'yoozes', 'a2-04/na0b a2-12/fb0 b1-10/la6 b2-03/tb1 b2-03/ra7 b2-03/ea2 b2-09/ra2 c1-01/fb2 c1-07/ra2 c2-03/x53 c2-10/x22 c2-10/fm'),
 ('used', 'jˈuzd', 'yoozd', 'b1-06/ra2'), ('excuses', 'ɪkskjˈuzɪz', '', 'c2-12/ra0'),
 ('live', 'lˈIv', 'lyve', 'b1-04/fa6 b1-08/x60 b2-02/la22 b2-02/la23 b2-03/x52 b2-03/cb0 b2-11/x26 c1-01/w22 c1-01/x22 c1-01/la0 c1-01/na1a c1-01/ca7 c1-01/fa4 c2-08/x56 c2-08/lb6 c2-08/lb32 c2-08/fa5 c2-08/ba12'),
 ('lives', 'lˈIvz', 'lyves', 'b1-02/ra2 b1-11/fb7 b2-12/ra16 c1-02/lb12 c1-09/ra11 c2-02/lb22 c2-08/ra1 c2-08/ra2 c2-11/ba28'),
 ('lead', 'lˈɛd', 'led', 'c2-02/cb3'), ('record', 'ɹɪkˈɔɹd', '|re-cord', 'b1-08/vr5 c2-04/ra1 c2-12/ra9 c2-12/wa3'), ('records', 'ɹɪkˈɔɹdz', '', 'b2-04/ba5'),
 ('separate', 'sˈɛpəɹAt', '|seppa-rate', 'a2-10/w62 a2-10/x62 b2-03/fa2'), ('permit', 'pəɹmˈɪt', '', 'c1-06/ra11'), ('suspect', 'səspˈɛkt', '', 'c2-09/x34 c2-09/nr0a'), ('suspects', 'səspˈɛkts', '', 'c1-03/ra8 c2-03/lb3 c2-03/wa2'),
 ('object', 'əbʤˈɛkt', '', 'c1-01/ba24 c1-02/wa4 c1-04/ta0 c1-04/wa2 c1-04/ea6 c1-06/wa2 c1-06/ba2 c2-01/ra6 c2-01/ra7 c2-01/ba31 c2-04/la5 c2-04/la19 c2-04/na1b c2-04/ca6'),
 ('presents', 'pɹəzˈɛnts', '', 'c1-06/wa0'), ('protest', 'pɹətˈɛst', '', 'b1-06/na0b'), ('convict', 'kənvˈɪkt', '|con-vict', 'c1-07/w59'), ('conduct', 'kəndˈʌkt', '|con-duct', 'c2-08/w65 c2-08/x65'), ('recall', 'ɹɪkˈɔl', '|re-call', 'c1-12/w23 c1-12/va4 c2-12/va1 c2-12/vr4'), ('refund', 'ɹˈifʌnd', '', 'c1-10/ra27 c2-02/la42'),
 ('increase', 'ɪnkɹˈis', '|in-crease', 'b1-06/w42'), ('transport', 'tɹænspˈɔɹt', '|trans-port', 'b1-11/w52'), ('intimate', 'ˈɪntəmət', '|intimet', 'c2-01/w39'), ('elaborate', 'ɪlˈæbəɹət', '|elaboret', 'c2-11/w48'), ('associate', 'əsˈOʃiət', 'associet', 'c1-04/w63 c1-04/x63'), ('alternate', 'ˈɔltəɹnət', 'alternet', 'c2-02/lb14 c2-08/ra18'),
 ('bow', 'bˈW', 'bough', 'b2-10/ca7 c1-01/w26 c1-01/x26 c1-01/la17 c1-01/la22'), ('bows', 'bˈWz', 'boughs', 'c2-10/ra4'), ('bowing', 'bˈWɪŋ', 'bough-ing', 'c1-01/la16 c1-01/la33 c1-02/ba32'), ('Polish', 'pˈɑlɪʃ', 'Pollish', 'c2-03/x28'), ('wound', 'wˈWnd', 'wownd', 'b2-10/ba2 c1-09/ba8 c2-03/ra6'),
 ('tear', 'tˈɛɹ', 'tair', 'b2-04/w67 b2-04/x67 b2-07/nr0b c1-06/va3 c1-06/la30 c1-06/la31 c2-06/lb16'), ('gentelman', 'ʤˈɛntəlmən', 'gentleman', 'b1-04/ba8'),
 # words the voice said badly in one sentence (at "cough" it really coughed)
 ('Cough', 'kˈɔf', 'Coff|Koff', 'k-38/m0 k-38/h1'), ('chore', 'ʧˈɔɹ', 'chorr|tchore|chor', 'b1-09/fa0'), ('Comb', 'kˈOm', 'Coam|Kohm|Kome', 'k-35/h3'), ('Vinegar', 'vˈɪnəɡəɹ', 'Vinnegar|Vinn-eh-gar|Vinehgar', 'b1-09/x56'), ('People', 'pˈipᵊl', 'Peeple|Pea-pull', 'c2-11/ba8')]
LINES = [(rf'\b(?:{word})\b', sounds, spelling, names.split()) for word, sounds, spelling, names in LINES]
def moved(texts):
    """Lines of the table that lost their word, because somebody changed the text. texts: {name: text}"""
    return [f'{n}: "{word[5:-3]}" is not in this line any more. Correct make/lines.py' for word, _, _, names in LINES for n in names if n not in texts or not re.search(word, texts[n], re.I)]
