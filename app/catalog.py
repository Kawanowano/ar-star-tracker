"""Compact bright-star and constellation line catalog (J2000 coordinates)."""

# RA is in hours, Dec and magnitude in degrees and apparent magnitude.
STARS = [
    ("Sirius", 6.7525, -16.7161, -1.46), ("Canopus", 6.3992, -52.6957, -0.74),
    ("Arcturus", 14.2610, 19.1824, -0.05), ("Vega", 18.6156, 38.7837, 0.03),
    ("Capella", 5.2782, 45.9980, 0.08), ("Rigel", 5.2423, -8.2016, 0.13),
    ("Procyon", 7.6550, 5.2250, 0.34), ("Betelgeuse", 5.9195, 7.4071, 0.42),
    ("Achernar", 1.6286, -57.2368, 0.46), ("Hadar", 14.0637, -60.3730, 0.61),
    ("Altair", 19.8464, 8.8683, 0.77), ("Acrux", 12.4433, -63.0991, 0.76),
    ("Aldebaran", 4.5987, 16.5093, 0.86), ("Antares", 16.4901, -26.4320, 1.06),
    ("Spica", 13.4199, -11.1614, 0.98), ("Pollux", 7.7553, 28.0262, 1.14),
    ("Fomalhaut", 22.9608, -29.6222, 1.16), ("Deneb", 20.6905, 45.2803, 1.25),
    ("Mimosa", 12.7953, -59.6888, 1.25), ("Regulus", 10.1395, 11.9672, 1.35),
    ("Adhara", 6.9771, -28.9721, 1.50), ("Shaula", 17.5601, -37.1038, 1.62),
    ("Castor", 7.5767, 31.8883, 1.58), ("Gacrux", 12.5194, -57.1132, 1.63),
    ("Bellatrix", 5.4189, 6.3497, 1.64), ("Elnath", 5.4382, 28.6075, 1.65),
    ("Miaplacidus", 9.2200, -69.7172, 1.67), ("Alnilam", 5.6036, -1.2019, 1.69),
    ("Alnair", 22.1372, -46.9609, 1.74), ("Alioth", 12.9005, 55.9598, 1.77),
    ("Alnitak", 5.6793, -1.9426, 1.77), ("Dubhe", 11.0621, 61.7508, 1.79),
    ("Mirfak", 3.4054, 49.8612, 1.79), ("Wezen", 7.1399, -26.3932, 1.83),
    ("Kaus Australis", 18.4029, -34.3846, 1.79), ("Avior", 8.3752, -59.5095, 1.86),
    ("Alkaid", 13.7923, 49.3133, 1.86), ("Menkalinan", 6.3827, 44.9474, 1.90),
    ("Atria", 16.8111, -69.0277, 1.91), ("Phecda", 11.8972, 53.6948, 2.44),
    ("Peacock", 20.4275, -56.7351, 1.94), ("Alphard", 9.4598, -8.6586, 1.98),
    ("Hamal", 2.1196, 23.4624, 2.00), ("Polaris", 2.5303, 89.2641, 1.98),
    ("Diphda", 0.7265, -17.9866, 2.02), ("Nunki", 18.9211, -26.2967, 2.05),
    ("Mirzam", 6.3783, -17.9559, 1.98), ("Sargas", 17.6219, -42.9978, 1.87),
    ("Alpheratz", 0.1398, 29.0904, 2.06), ("Kochab", 14.8451, 74.1555, 2.08),
]

# Each polyline is a simple stick figure using catalog star names.
CONSTELLATIONS = {
    "Orion": [("Betelgeuse", "Bellatrix"), ("Betelgeuse", "Alnilam"), ("Bellatrix", "Alnilam"),
              ("Alnilam", "Alnitak"), ("Alnilam", "Rigel"), ("Alnitak", "Rigel")],
    "Crux": [("Acrux", "Gacrux"), ("Mimosa", "Gacrux"), ("Acrux", "Mimosa")],
    "Scorpius": [("Antares", "Shaula"), ("Shaula", "Sargas"), ("Antares", "Kaus Australis")],
    "Ursa Major": [("Dubhe", "Phecda"), ("Phecda", "Alioth"),
                   ("Alioth", "Alkaid"), ("Dubhe", "Alioth")],
}

PLANETS = ("Mercury", "Venus", "Mars", "Jupiter", "Saturn")

# Approximate stellar distances for the compact bright-star catalog.
STAR_DISTANCE_LY = {
    "Sirius": 8.6, "Canopus": 310, "Arcturus": 36.7, "Vega": 25.0, "Capella": 42.9,
    "Rigel": 860, "Procyon": 11.5, "Betelgeuse": 548, "Achernar": 139, "Hadar": 390,
    "Altair": 16.7, "Acrux": 320, "Aldebaran": 65, "Antares": 550, "Spica": 250,
    "Pollux": 33.8, "Fomalhaut": 25.1, "Deneb": 2615, "Mimosa": 280, "Regulus": 79,
    "Adhara": 430, "Shaula": 570, "Castor": 51, "Gacrux": 88, "Bellatrix": 250,
    "Elnath": 134, "Miaplacidus": 113, "Alnilam": 2000, "Alnair": 101, "Alioth": 82.6,
    "Alnitak": 1260, "Dubhe": 123, "Mirfak": 510, "Wezen": 1600, "Kaus Australis": 143,
    "Avior": 630, "Alkaid": 103, "Menkalinan": 81, "Atria": 415, "Phecda": 83,
    "Peacock": 179, "Alphard": 177, "Hamal": 66, "Polaris": 446, "Diphda": 96,
    "Nunki": 228, "Mirzam": 500, "Sargas": 270, "Alpheratz": 97, "Kochab": 130,
}

# Rasi tidak berada pada satu kedalaman; these are representative visual anchors.
CONSTELLATION_DISTANCE_LY = {
    "Orion": 1344, "Crux": 320, "Scorpius": 550, "Ursa Major": 83,
}
