// Reference data kept from the first version of the planner: stations, train fares, travel times.
const STATIONS=[
['BJS','Beijing South / West','Beijing','China',39.865,116.379],
['SHH','Shanghai Hongqiao','Shanghai','China',31.194,121.320],
['CDE','Chengdu East','Chengdu','China',30.630,104.141],
['CQN','Chongqing West / North','Chongqing','China',29.497,106.434],
['GZS','Guangzhou South','Guangzhou','China',22.989,113.269],
['SZN','Shenzhen North','Shenzhen','China',22.610,114.029],
['TYO','Tokyo','Tokyo','Japan',35.681,139.767],
['NRS','Narita Airport (N’EX)','Narita','Japan',35.765,140.386],
['SDJ','Sendai','Sendai','Japan',38.260,140.882],
['KNZ','Kanazawa','Kanazawa','Japan',36.578,136.648],
['NGY','Nagoya','Nagoya','Japan',35.171,136.882],
['KYO','Kyoto','Kyoto','Japan',34.985,135.759],
['OSA','Shin-Osaka','Osaka','Japan',34.733,135.500],
['HIJ','Hiroshima','Hiroshima','Japan',34.398,132.475],
['FUK','Hakata','Fukuoka','Japan',33.590,130.421],
['MDA','Madrid Atocha','Madrid','Spain',40.407,-3.691],
['BCS','Barcelona Sants','Barcelona','Spain',41.379,2.140],
['SVQ','Sevilla Santa Justa','Seville','Spain',37.392,-5.975],
['VLC','Valencia Joaquín Sorolla','Valencia','Spain',39.459,-0.383],
['AGM','Málaga María Zambrano','Málaga','Spain',36.712,-4.432]];

// lines the rail map does not have, drawn by hand along the track, station by station (lon, lat)
const TRACKS={'TYO-NRS':[[139.767,35.681],[139.774,35.689],[139.782,35.693],[139.814,35.697],[139.858,35.717],[139.909,35.729],[139.985,35.701],[140.024,35.691],[140.066,35.661],[140.094,35.638],[140.124,35.613],[140.168,35.670],[140.223,35.723],[140.315,35.776],[140.386,35.773],[140.386,35.765]]};
const trackOf=(a,b)=>TRACKS[a+'-'+b]||(TRACKS[b+'-'+a]&&[...TRACKS[b+'-'+a]].reverse())||null;
const FARES=[
// China: second-class fares between the five cities (typical off-peak; fares are dynamic).
['BJS','SHH',626,'CNY','2nd class'],['BJS','GZS',862,'CNY','2nd class'],['BJS','SZN',941,'CNY','2nd class'],['BJS','CDE',784,'CNY','2nd class'],
['SHH','GZS',793,'CNY','2nd class'],['SHH','SZN',552,'CNY','2nd class'],['SHH','CDE',721,'CNY','2nd class'],
['BJS','CQN',1056,'CNY','2nd class'],['SHH','CQN',906,'CNY','2nd class'],['GZS','CQN',583,'CNY','2nd class'],['SZN','CQN',638,'CNY','2nd class'],['CDE','CQN',154,'CNY','2nd class'],
['GZS','SZN',75,'CNY','2nd class'],['GZS','CDE',520,'CNY','2nd class'],['SZN','CDE',721,'CNY','2nd class'],
['TYO','NGY',11300,'JPY','reserved seat'],['TYO','KYO',14370,'JPY','reserved seat'],['TYO','OSA',14920,'JPY','reserved seat'],['TYO','HIJ',19760,'JPY','reserved seat'],
['TYO','KNZ',14380,'JPY','reserved seat'],['TYO','SDJ',11410,'JPY','reserved seat'],['NRS','TYO',3070,'JPY','reserved seat','Narita Express'],['NGY','KYO',5910,'JPY','reserved seat'],
['NGY','OSA',6680,'JPY','reserved seat'],['KYO','OSA',1450,'JPY','non-reserved'],['OSA','HIJ',10620,'JPY','reserved seat'],['TYO','FUK',23390,'JPY','reserved seat'],['NGY','HIJ',14380,'JPY','reserved seat'],['NGY','FUK',19390,'JPY','reserved seat'],['KYO','HIJ',11620,'JPY','reserved seat'],['KYO','FUK',16360,'JPY','reserved seat'],['HIJ','FUK',9350,'JPY','reserved seat'],['OSA','FUK',15600,'JPY','reserved seat'],
['MDA','BCS',30,'EUR','typical low fare'],['MDA','SVQ',30,'EUR','typical low fare'],['MDA','VLC',20,'EUR','typical low fare'],['MDA','AGM',35,'EUR','typical low fare']];
const ETA={'BJS-SHH':258,'BJS-GZS':470,'BJS-SZN':510,'BJS-CDE':458,'BJS-CQN':470,'SHH-GZS':400,'SHH-SZN':420,'SHH-CDE':660,'SHH-CQN':540,'GZS-SZN':30,'GZS-CDE':420,'GZS-CQN':360,'SZN-CDE':470,'SZN-CQN':420,'CDE-CQN':65,
  'TYO-NGY':95,'TYO-KYO':135,'TYO-OSA':150,'TYO-HIJ':235,'TYO-FUK':300,'TYO-KNZ':150,'TYO-SDJ':95,'NRS-TYO':55,'NGY-KYO':35,'NGY-OSA':50,'NGY-HIJ':135,'NGY-FUK':200,'KYO-OSA':15,'KYO-HIJ':100,'KYO-FUK':165,'OSA-HIJ':85,'OSA-FUK':150,'HIJ-FUK':65,
  'MDA-BCS':150,'MDA-SVQ':150,'MDA-VLC':100,'MDA-AGM':160};
const CHEAP=[
['BJS','SHH',304,'CNY','overnight train, hard sleeper',720],['BJS','GZS',451,'CNY','overnight train, hard sleeper',1260],['BJS','SZN',462,'CNY','overnight train, hard sleeper',1440],
['BJS','CDE',418,'CNY','overnight train, hard sleeper',1620],['BJS','CQN',400,'CNY','overnight train, hard sleeper',1380],['SHH','GZS',371,'CNY','overnight train, hard sleeper',1140],
['SHH','SZN',400,'CNY','overnight train, hard sleeper',1200],['SHH','CDE',450,'CNY','overnight train, hard sleeper',1800],['SHH','CQN',400,'CNY','overnight train, hard sleeper',1500],
['GZS','SZN',60,'CNY','regular train, 2nd class',80],['GZS','CDE',380,'CNY','overnight train, hard sleeper',1620],['GZS','CQN',350,'CNY','overnight train, hard sleeper',1440],
['SZN','CDE',400,'CNY','overnight train, hard sleeper',1800],['SZN','CQN',370,'CNY','overnight train, hard sleeper',1560],['CDE','CQN',46,'CNY','slow train, hard seat',240],
['TYO','NGY',3500,'JPY','highway bus',360],['TYO','KYO',4500,'JPY','overnight bus',480],['TYO','OSA',4500,'JPY','overnight bus',510],['TYO','HIJ',7000,'JPY','overnight bus',720],['TYO','FUK',9000,'JPY','overnight bus',900],
['NGY','KYO',2310,'JPY','local JR trains',130],['NGY','OSA',2500,'JPY','highway bus',180],['NGY','HIJ',6000,'JPY','overnight bus',540],['NGY','FUK',8000,'JPY','overnight bus',660],
['KYO','OSA',580,'JPY','JR Special Rapid',29],['KYO','HIJ',4500,'JPY','highway bus',360],['KYO','FUK',6000,'JPY','overnight bus',600],['OSA','HIJ',4000,'JPY','highway bus',300],['OSA','FUK',5500,'JPY','overnight bus',570],['HIJ','FUK',4300,'JPY','highway bus',270]];
