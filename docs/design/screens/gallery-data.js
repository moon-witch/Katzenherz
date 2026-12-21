const monthlyPrice = 'CHF 15 pro Monat'
const images={"54": "../assets/website/animals/calimero/c585e390-e97e-41ce-827b-053b339db16a.jpg", "23": "../assets/website/animals/amber/20a4355d-f85c-4566-9cd4-995c1e322790.jpg", "14": "../assets/website/animals/onkel/25f2fa4c-977b-4071-959e-52b36d49bae9.jpg", "51": "../assets/website/animals/cali/8dcef411-cc0a-4e0a-988c-68c98de181f2.jpg", "279": "../assets/website/animals/tipy/2cdbe4da-1e85-476a-a1b3-78cdfef15b99.jpg", "311": "../assets/website/animals/pirate/619b707c-e9ed-4cb3-9b6c-51b3f3c3ef87.jpg", "34": "../assets/website/animals/azhar/c8e41572-1300-4949-b33c-fc62e90202c9.jpg", "218": "../assets/website/animals/pepper/fcdf4a00-88a6-41c3-9ded-cc51602db56b.jpg", "36": "../assets/website/animals/bamboo/2f506788-48a9-4d4b-8e32-6441d0ac02ed.jpg", "63": "../assets/website/animals/chocco/6e02dc59-339d-4524-b3ae-30de88a1551b.jpg"};
const $=s=>document.querySelector(s),icons={
heart:'M20 5C17 2 14 3 12 6C10 3 7 2 4 5C0 10 5 15 12 21C19 15 24 10 20 5Z',
pin:'M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
user:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',
menu:'M3 6h18M3 12h18M3 18h18',x:'M5 5l14 14M19 5L5 19',
filter:'M3 7h6m4 0h8M3 17h11m4 0h3M9 4v6M17 14v6'}
const icon=i=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[i]+'"/></svg>'
images[99]='../assets/website/animals/mitfutter-katze/f66f16ba-a838-43c8-b026-831c5716bb6e.png'
const cats=[
[14,'Onkel','Kater',8,'Wenn bei Piroska ein kleines Kätzchen einzieht, ist Onkel gleich zur Stelle. Er kümmert sich liebevoll um die Kleinen.',35],
[51,'Cali','Katze',11,'Als Piroska Cali und ihre Geschwister fand, waren sie erst vier Monate alt. Heute lebt Cali in einer ihrer Kolonien.',34],
[279,'Tipy','Katze',7,'Piroska kennt Tipy seit 2020 und begleitet sie seitdem.',43],
[34,'Azhar','Kater',6,'Als Azhar zu uns kam, war er sehr scheu. Mit jedem Besuch wuchs sein Vertrauen.',36],
[311,'Pirate','Kater',null,'Pirate kam zusammen mit 18 anderen Katzen zu Dora. Nach seiner Operation geht es ihm wieder besser.',52,'Einäugig'],
[218,'Pepper','Kater',8,'Rund um Piroskas Haus ist Pepper oft mit seinen Brüdern unterwegs.',38],
[54,'Calimero','Kater',5,'Eines Tages stand Calimero bei Piroska vor der Tür. Es gefiel ihm so gut, dass er blieb.',32,'Atemwegsprobleme'],
[23,'Amber','Katze',4,'Auf der Suche nach einem sicheren Platz hat Amber schon die Kolonie gewechselt.',44],
[36,'Bamboo','Kater',3,'Mal ist Bamboo bei Arias Kolonie, mal schaut er bei Piroska vorbei.',40],
[63,'Chocco','Kater',2,'Piroska entdeckte Chocco mit seiner Mutter und seinem Bruder in einer Kiste.',40],
[99,'Schwarze Katze','Katze',13,'Diese ältere Katze ist mit Selena befreundet. In der Kolonie bekommt sie täglich Futter.',32,'Mitfutter-Katze']
].map(([id,name,sex,age,story,y,need])=>({colony:id===99,id,name,sex,age,story,y,need,place:id===311?'Athen':'Kreta'}))
const labels=[['Geschlecht','Katze','Kater'],['Alter','Bis 5 Jahre','6–9 Jahre','Ab 10 Jahren'],['Besonderheiten','Besondere Pflege','Mitfutter-Katzen'],['Standort','Kreta','Athen'],['Sortieren nach','Name A–Z','Name Z–A','Jüngste zuerst','Älteste zuerst']]
