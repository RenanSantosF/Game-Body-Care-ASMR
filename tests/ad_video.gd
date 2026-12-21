extends Node
# (dev) grava cenas de jogo de verdade para o vídeo de anúncio.
# Rodar com o Movie Maker do Godot, por exemplo:
#   CLIPS=0,1 OUT=/tmp/x xvfb-run godot --path . --resolution 1080x1920 \
#     --write-movie /tmp/x/clips.avi --fixed-fps 30 res://tests/ad_video.tscn
# Para cada cena, grava em OUT/clips.json o quadro de início e fim do tratamento.

const CLIPS := [
	{"lab": ["carbunculo"], "part": "costas"},
	{"lab": ["espinha"], "part": "rosto"},
	{"lab": ["acne_costas"], "part": "costas"},
	{"lab": ["farpa"], "part": "mao"},
	{"lab": ["carrapato"], "part": "mao"},
	{"lab": ["barba"], "part": "rosto"},
	{"lab": ["piolhos"], "part": "cabeca"},
	{"lab": ["unha_encravada"], "part": "pe"},
	{"lab": ["calo"], "part": "pe"},
	{"lab": ["verme"], "part": "mao"},
	{"lab": ["larvas"], "part": "costas"},
	{"lab": ["abscesso"], "part": "costas"},
	{"lab": ["bicho_pe"], "part": "pe"},
	{"lab": ["abscesso", "espinha", "sujeira"], "part": "mao", "result": true},
]

var out := OS.get_environment("OUT")
var runner
var log := []
var f0 := 0

func _ready() -> void:
	f0 = Engine.get_frames_drawn()
	for tl in Defs.TOOL_ORDER:
		GameData.owned[tl] = 1
	GameData.sound_on = true
	Sfx.set_music_enabled(false)
	GameData.set_language("pt", false)
	runner = load("res://tests/test_runner.gd").new()
	add_child(runner)
	var ids := OS.get_environment("CLIPS")
	var which: Array = []
	if ids == "":
		which = range(CLIPS.size())
	else:
		for s in ids.split(","):
			which.append(int(s))
	for i in which:
		await _clip(i)
	var f := FileAccess.open(out + "/clips.json", FileAccess.WRITE)
	f.store_string(JSON.stringify(log))
	f.close()
	get_tree().quit()

func _frame() -> int:
	return Engine.get_frames_drawn() - f0

func _clip(i: int) -> void:
	var c: Dictionary = CLIPS[i]
	GameData.set_meta("lab_problems", c["lab"])
	GameData.set_meta("lab_part", c["part"])
	GameData.current_level = 9 if c.get("result", false) else 12
	var game = load("res://scenes/game.tscn").instantiate()
	add_child(game)
	while not game.input_ok:
		await get_tree().create_timer(0.2).timeout
	var e := {"clip": i, "id": c["lab"][0], "intro": _frame()}
	var stages := []
	for p in game.problems:
		while not p.done:
			game._focus_on(p)
			await _w(0.5)
			game._select_tool(p.tool())
			await _w(0.15)
			stages.append([_frame(), p.tool()])
			await runner.solve(game, p)
	e["stages"] = stages
	e["solved"] = _frame()
	await _w(8.0 if c.get("result", false) else 1.2)
	e["end"] = _frame()
	log.append(e)
	print("cena ", i, " ", e)
	game.queue_free()
	await _w(0.2)

func _w(s: float) -> void:
	await get_tree().create_timer(s).timeout
