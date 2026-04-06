<template>
  <div class="poker-game">
    <h1>七零二五三游戏</h1>
    <div class="game-container">
      <div class="room-controls">
        <input v-model="roomId" placeholder="输入房间号" />
        <button @click="createRoom">创建房间</button>
        <button @click="joinRoom">加入房间</button>
      </div>
      <div v-if="currentRoom" class="game-board">
        <div class="room-info">
          <p>房间号: {{ currentRoom }}</p>
          <p>当前玩家: {{ playerName }}</p>
          <p>剩余牌数: {{ remainingDeck.length }}</p>
        </div>
        <!-- 电脑手牌（顶部） -->
        <div class="opponent-hand">
          <h3>电脑手牌 ({{ computerHand.length }}张)</h3>
          <div class="cards">
            <div v-for="i in computerHand.length" :key="'opponent-' + i" class="card card-back">
              🂠
            </div>
          </div>
        </div>
        <!-- 出牌区域（中间） -->
        <div class="play-area">
          <h3>当前出牌</h3>
          <!-- 本回合之前出的牌（小尺寸） -->
          <div v-if="roundPlayedCards.length > lastPlayedCards.length" class="previous-cards">
            <div 
              v-for="(card, index) in roundPlayedCards.filter(c => !lastPlayedCards.includes(c))" 
              :key="card.id" 
              class="card card-small"
              :class="{ 
                red: card.suit === '♥' || card.suit === '♦',
                black: card.suit === '♠' || card.suit === '♣'
              }"
            >
              {{ card.suit }}{{ card.rank }}
            </div>
          </div>
          <!-- 当前出牌（正常尺寸） -->
          <div class="cards">
            <div 
              v-for="card in lastPlayedCards" 
              :key="card.id" 
              class="card"
              :class="{ 
                red: card.suit === '♥' || card.suit === '♦',
                black: card.suit === '♠' || card.suit === '♣'
              }"
            >
              {{ card.suit }}{{ card.rank }}
            </div>
          </div>
        </div>
        <!-- 游戏消息 -->
        <div class="game-message" v-if="gameMessage">
          <p>{{ gameMessage }}</p>
        </div>
        <!-- 操作按钮 -->
        <div class="actions">
          <button @click="playCards" :disabled="!canPlayCards || currentTurn !== 'player'">出牌</button>
          <button @click="pass" :disabled="!canPass || currentTurn !== 'player'">过牌</button>
          <button @click="drawCards" :disabled="lastPlayedCards.length > 0 || roundWinner === null">补牌</button>
        </div>
        <!-- 玩家手牌（底部） -->
        <div class="hand">
          <h3>我的手牌 ({{ hand.length }}张)</h3>
          <div class="cards">
            <div 
              v-for="card in hand" 
              :key="card.id" 
              class="card"
              :class="{ 
                selected: selectedCards.includes(card),
                red: card.suit === '♥' || card.suit === '♦',
                black: card.suit === '♠' || card.suit === '♣'
              }"
              @click="toggleCard(card)"
            >
              {{ card.suit }}{{ card.rank }}
            </div>
          </div>
        </div>
        <!-- 游戏结果 -->
        <div v-if="gameResult" class="game-result">
          <h2>{{ gameResult }}</h2>
          <button @click="resetGame">重新开始</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed } from 'vue'

export default {
  name: 'PokerGame',
  setup() {
    const roomId = ref('')
    const currentRoom = ref(null)
    const playerName = ref('玩家' + Math.floor(Math.random() * 1000))
    const hand = ref([])
    const selectedCards = ref([])
    const deck = ref([])
    const remainingDeck = ref([])
    const lastPlayedCards = ref([])
    const gameResult = ref('')
    const computerHand = ref([])
    const currentTurn = ref('player') // 'player' or 'computer'
    const gameMessage = ref('')
    const roundWinner = ref(null) // 'player' or 'computer' or null
    const roundPlayedCards = ref([]) // 存储本回合的所有出牌

    // 牌面大小顺序：7、大王、小王、2、5、3、A、K、Q、J、10、9、8、6、4
    const cardRankOrder = {
      '7': 13,
      '大王': 12, // 大王
      '小王': 11, // 小王
      '2': 10,
      '5': 9,
      '3': 8,
      'A': 7,
      'K': 6,
      'Q': 5,
      'J': 4,
      '10': 3,
      '9': 2,
      '8': 1,
      '6': 0,
      '4': -1
    }

    const createDeck = () => {
      const suits = ['♠', '♥', '♣', '♦']
      const ranks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A']
      const newDeck = []
      let id = 0
      
      // 添加普通牌
      for (const suit of suits) {
        for (const rank of ranks) {
          newDeck.push({ id: id++, suit, rank })
        }
      }
      
      // 添加大小王
      newDeck.push({ id: id++, suit: '🃏', rank: '大王' }) // 大王
      newDeck.push({ id: id++, suit: '🂿', rank: '小王' }) // 小王
      
      return newDeck
    }

    const shuffle = (deck) => {
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]]
      }
      return deck
    }

    const dealCards = () => {
      deck.value = shuffle(createDeck())
      remainingDeck.value = [...deck.value]
      hand.value = remainingDeck.value.splice(0, 5)
      computerHand.value = remainingDeck.value.splice(0, 5)
      lastPlayedCards.value = []
      roundPlayedCards.value = []
      gameResult.value = ''
      currentTurn.value = 'player'
      gameMessage.value = '轮到你出牌'
      roundWinner.value = null
    }

    const createRoom = () => {
      currentRoom.value = Math.random().toString(36).substring(2, 8).toUpperCase()
      dealCards()
    }

    const joinRoom = () => {
      if (roomId.value) {
        currentRoom.value = roomId.value.toUpperCase()
        dealCards()
      }
    }

    const resetGame = () => {
      dealCards()
      computerHand.value = []
      currentTurn.value = 'player'
      gameMessage.value = '轮到你出牌'
      roundWinner.value = null
      roundPlayedCards.value = []
    }

    const toggleCard = (card) => {
      const index = selectedCards.value.indexOf(card)
      if (index > -1) {
        selectedCards.value.splice(index, 1)
      } else {
        selectedCards.value.push(card)
      }
    }

    // 检查牌型
    const checkCardType = (cards) => {
      if (cards.length === 1) {
        return { type: 'single', rank: cards[0].rank }
      } else if (cards.length === 2) {
        if (cards[0].rank === cards[1].rank) {
          return { type: 'pair', rank: cards[0].rank }
        }
      } else if (cards.length === 3) {
        if (cards[0].rank === cards[1].rank && cards[1].rank === cards[2].rank) {
          return { type: 'triple', rank: cards[0].rank }
        }
      } else if (cards.length === 4) {
        if (cards[0].rank === cards[1].rank && cards[1].rank === cards[2].rank && cards[2].rank === cards[3].rank) {
          return { type: 'quad', rank: cards[0].rank }
        }
      }
      return null
    }

    // 比较牌面大小
    const compareCards = (card1, card2) => {
      return cardRankOrder[card1.rank] - cardRankOrder[card2.rank]
    }

    // 检查是否可以出牌
    const canPlayCards = computed(() => {
      if (selectedCards.value.length === 0) return false
      
      const cardType = checkCardType(selectedCards.value)
      if (!cardType) return false
      
      // 如果是第一轮或者上一轮对手过牌，任意符合牌型的牌都可以出
      if (lastPlayedCards.value.length === 0) return true
      
      // 检查牌型是否一致
      if (selectedCards.value.length !== lastPlayedCards.value.length) return false
      
      // 检查牌面大小
      const lastCardType = checkCardType(lastPlayedCards.value)
      if (!lastCardType) return false
      
      return cardRankOrder[cardType.rank] > cardRankOrder[lastCardType.rank]
    })

    // 检查是否可以过牌
    const canPass = computed(() => {
      return lastPlayedCards.value.length > 0
    })

    // 检查是否集齐7 0 2 5 3五张牌
    const checkWinningHand = (cards) => {
      const ranks = cards.map(card => card.rank).sort()
      // 检查是否包含7、2、5、3，以及大小王中的任意一个
      const has7 = ranks.includes('7')
      const has2 = ranks.includes('2')
      const has5 = ranks.includes('5')
      const has3 = ranks.includes('3')
      const hasJoker = ranks.includes('大王') || ranks.includes('小王')
      return has7 && has2 && has5 && has3 && hasJoker
    }

    // 电脑出牌逻辑
    const computerPlay = () => {
      gameMessage.value = '电脑正在思考...'
      
      // 延迟执行，模拟电脑思考
      setTimeout(() => {
        // 检查是否集齐7 0 2 5 3五张牌
        if (checkWinningHand(computerHand.value)) {
          gameResult.value = '电脑获胜！集齐了7 0 2 5 3五张牌！'
          return
        }
        
        // 寻找可以出的牌
        let playableCards = []
        
        // 尝试出单张
        for (let i = 0; i < computerHand.value.length; i++) {
          const card = computerHand.value[i]
          if (lastPlayedCards.value.length === 0 || 
              (lastPlayedCards.value.length === 1 && 
               cardRankOrder[card.rank] > cardRankOrder[lastPlayedCards.value[0].rank])) {
            playableCards = [card]
            break
          }
        }
        
        // 尝试出对子
        if (playableCards.length === 0 && lastPlayedCards.value.length === 2) {
          for (let i = 0; i < computerHand.value.length - 1; i++) {
            for (let j = i + 1; j < computerHand.value.length; j++) {
              if (computerHand.value[i].rank === computerHand.value[j].rank &&
                  cardRankOrder[computerHand.value[i].rank] > cardRankOrder[lastPlayedCards.value[0].rank]) {
                playableCards = [computerHand.value[i], computerHand.value[j]]
                break
              }
            }
            if (playableCards.length > 0) break
          }
        }
        
        // 尝试出三张
        if (playableCards.length === 0 && lastPlayedCards.value.length === 3) {
          for (let i = 0; i < computerHand.value.length - 2; i++) {
            for (let j = i + 1; j < computerHand.value.length - 1; j++) {
              for (let k = j + 1; k < computerHand.value.length; k++) {
                if (computerHand.value[i].rank === computerHand.value[j].rank &&
                    computerHand.value[j].rank === computerHand.value[k].rank &&
                    cardRankOrder[computerHand.value[i].rank] > cardRankOrder[lastPlayedCards.value[0].rank]) {
                  playableCards = [computerHand.value[i], computerHand.value[j], computerHand.value[k]]
                  break
                }
              }
              if (playableCards.length > 0) break
            }
            if (playableCards.length > 0) break
          }
        }
        
        // 尝试出四张
        if (playableCards.length === 0 && lastPlayedCards.value.length === 4) {
          for (let i = 0; i < computerHand.value.length - 3; i++) {
            if (computerHand.value[i].rank === computerHand.value[i+1].rank &&
                computerHand.value[i+1].rank === computerHand.value[i+2].rank &&
                computerHand.value[i+2].rank === computerHand.value[i+3].rank &&
                cardRankOrder[computerHand.value[i].rank] > cardRankOrder[lastPlayedCards.value[0].rank]) {
              playableCards = [computerHand.value[i], computerHand.value[i+1], computerHand.value[i+2], computerHand.value[i+3]]
              break
            }
          }
        }
        
        // 如果有可以出的牌
        if (playableCards.length > 0) {
          lastPlayedCards.value = [...playableCards]
          roundPlayedCards.value = [...roundPlayedCards.value, ...playableCards]
          computerHand.value = computerHand.value.filter(card => !playableCards.includes(card))
          gameMessage.value = '电脑出牌'
          // 不需要显示具体出牌内容，因为中间已经显示了
        } else {
          // 过牌
          roundWinner.value = 'player'
          lastPlayedCards.value = []
          gameMessage.value = '电脑过牌\n你为本回合胜者'
        }
        
        // 检查游戏是否结束
        if (computerHand.value.length === 0) {
          gameResult.value = '电脑获胜！电脑先出完了所有牌！'
          return
        } else if (remainingDeck.value.length === 0 && computerHand.value.length === 0 && hand.value.length === 0) {
          gameResult.value = '平局！'
          return
        }
        
        // 电脑出牌后，切换到玩家回合
        currentTurn.value = 'player'
        gameMessage.value += '\n轮到你出牌'
      }, 1000)
    }

    const playCards = () => {
      if (!canPlayCards.value || currentTurn.value !== 'player') return
      
      // 检查是否集齐7 0 2 5 3五张牌
      if (checkWinningHand(selectedCards.value)) {
        gameResult.value = '恭喜你获胜！集齐了7 0 2 5 3五张牌！'
        return
      }
      
      // 出牌
      lastPlayedCards.value = [...selectedCards.value]
      roundPlayedCards.value = [...roundPlayedCards.value, ...selectedCards.value]
      hand.value = hand.value.filter(card => !selectedCards.value.includes(card))
      gameMessage.value = '你出牌'
      // 不需要显示具体出牌内容，因为中间已经显示了
      
      // 检查游戏是否结束
      if (hand.value.length === 0) {
        gameResult.value = '恭喜你获胜！你先出完了所有牌！'
        return
      } else if (remainingDeck.value.length === 0 && hand.value.length === 0) {
        gameResult.value = '平局！'
        return
      }
      
      selectedCards.value = []
      
      // 轮到电脑
      currentTurn.value = 'computer'
      computerPlay()
    }

    const pass = () => {
      if (!canPass.value || currentTurn.value !== 'player') return
      
      // 玩家过牌，电脑为本回合胜者
      roundWinner.value = 'computer'
      
      // 清空上一轮出牌
      lastPlayedCards.value = []
      gameMessage.value = '你过牌\n电脑为本回合胜者\n点击补牌按钮补齐手牌'
      selectedCards.value = []
      
      // 保持玩家回合，等待点击补牌
      // currentTurn.value 保持为 'player'
      // 不立即调用 computerPlay()，等待补牌后再开始下一回合
    }

    const drawCards = () => {
      if (lastPlayedCards.value.length > 0) return
      
      // 胜方先补牌
      if (roundWinner.value === 'player') {
        // 玩家先补牌
        if (remainingDeck.value.length > 0) {
          const playerCardsToDraw = Math.min(5 - hand.value.length, remainingDeck.value.length)
          hand.value = [...hand.value, ...remainingDeck.value.splice(0, playerCardsToDraw)]
        }
        // 电脑后补牌
        if (remainingDeck.value.length > 0) {
          const computerCardsToDraw = Math.min(5 - computerHand.value.length, remainingDeck.value.length)
          computerHand.value = [...computerHand.value, ...remainingDeck.value.splice(0, computerCardsToDraw)]
        }
      } else if (roundWinner.value === 'computer') {
        // 电脑先补牌
        if (remainingDeck.value.length > 0) {
          const computerCardsToDraw = Math.min(5 - computerHand.value.length, remainingDeck.value.length)
          computerHand.value = [...computerHand.value, ...remainingDeck.value.splice(0, computerCardsToDraw)]
        }
        // 玩家后补牌
        if (remainingDeck.value.length > 0) {
          const playerCardsToDraw = Math.min(5 - hand.value.length, remainingDeck.value.length)
          hand.value = [...hand.value, ...remainingDeck.value.splice(0, playerCardsToDraw)]
        }
      } else {
        // 没有胜者时，玩家先补牌
        if (remainingDeck.value.length > 0) {
          const playerCardsToDraw = Math.min(5 - hand.value.length, remainingDeck.value.length)
          hand.value = [...hand.value, ...remainingDeck.value.splice(0, playerCardsToDraw)]
        }
        if (remainingDeck.value.length > 0) {
          const computerCardsToDraw = Math.min(5 - computerHand.value.length, remainingDeck.value.length)
          computerHand.value = [...computerHand.value, ...remainingDeck.value.splice(0, computerCardsToDraw)]
        }
      }
      
      // 清除当前出牌区内容
      lastPlayedCards.value = []
      roundPlayedCards.value = [] // 清除本回合所有出牌
      gameMessage.value = '双方补牌完成'
      
      // 补牌后，由本回合胜者先开始下一回合
      if (roundWinner.value === 'computer') {
        // 电脑先出牌
        currentTurn.value = 'computer'
        gameMessage.value += '\n轮到电脑出牌'
        computerPlay()
      } else {
        // 玩家先出牌
        currentTurn.value = 'player'
        gameMessage.value += '\n轮到你出牌'
      }
      
      roundWinner.value = null
    }

    return {
      roomId,
      currentRoom,
      playerName,
      hand,
      selectedCards,
      remainingDeck,
      lastPlayedCards,
      roundPlayedCards,
      gameResult,
      computerHand,
      currentTurn,
      gameMessage,
      roundWinner,
      canPlayCards,
      canPass,
      createRoom,
      joinRoom,
      resetGame,
      toggleCard,
      playCards,
      pass,
      drawCards
    }
  }
}
</script>

<style scoped>
.poker-game {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
  font-family: Arial, sans-serif;
}

.game-container {
  margin-top: 20px;
}

.room-controls {
  margin-bottom: 20px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.room-controls input {
  padding: 8px 12px;
  border: 1px solid #ccc;
  border-radius: 4px;
  font-size: 16px;
  flex: 1;
  max-width: 300px;
}

.room-controls button {
  padding: 8px 16px;
  background-color: #4CAF50;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 16px;
  transition: background-color 0.3s;
}

.room-controls button:hover {
  background-color: #45a049;
}

.game-board {
  border: 2px solid #333;
  padding: 20px;
  border-radius: 8px;
  background-color: #f9f9f9;
}

.room-info {
  margin-bottom: 20px;
  padding: 15px;
  background-color: #e3f2fd;
  border-radius: 4px;
  border-left: 4px solid #2196F3;
}

.room-info p {
  margin: 5px 0;
  font-size: 14px;
  color: #333;
}

.hand {
  margin: 20px 0;
}

.hand h3 {
  margin-bottom: 10px;
  color: #333;
}

.cards {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 10px;
}

.card {
  width: 70px;
  height: 90px;
  border: 2px solid #333;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  font-weight: bold;
  cursor: pointer;
  background-color: white;
  transition: all 0.2s;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0,0,0,0.2);
}

.card.selected {
  background-color: #e3f2fd;
  border-color: #2196F3;
  box-shadow: 0 0 0 2px #2196F3;
}

.card.red {
  color: #e53935;
}

.card.black {
  color: #1a1a1a;
}

.card.card-back {
  background-color: #2c3e50;
  color: #ecf0f1;
  font-size: 24px;
}

.opponent-hand {
  margin: 20px 0;
}

.opponent-hand h3 {
  margin-bottom: 10px;
  color: #333;
}

.play-area {
  margin: 30px 0;
  padding: 20px;
  background-color: #f0f8ff;
  border-radius: 8px;
  border: 2px solid #87ceeb;
}

.play-area h3 {
  margin-bottom: 15px;
  color: #1976D2;
  text-align: center;
}

.previous-cards {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 15px;
  justify-content: center;
}

.card-small {
  width: 40px;
  height: 25px;
  font-size: 10px;
  padding: 2px;
  margin: 0 1px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.play-area .cards {
  justify-content: center;
}

.game-message {
  margin: 20px 0;
  padding: 15px;
  background-color: #fff3e0;
  border-radius: 4px;
  border-left: 4px solid #ff9800;
}

.game-message p {
  margin: 0;
  font-size: 16px;
  color: #e65100;
  white-space: pre-line;
}

/* 响应式布局调整 */
@media (max-width: 768px) {
  .play-area {
    margin: 20px 0;
    padding: 15px;
  }
  
  .opponent-hand,
  .hand {
    margin: 15px 0;
  }
}

.actions {
  margin: 20px 0;
  display: flex;
  gap: 15px;
}

.actions button {
  padding: 12px 24px;
  background-color: #2196F3;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 16px;
  transition: background-color 0.3s;
  min-width: 100px;
}

.actions button:hover:not(:disabled) {
  background-color: #1976D2;
}

.actions button:disabled {
  background-color: #ccc;
  cursor: not-allowed;
}

.game-result {
  margin-top: 20px;
  padding: 20px;
  background-color: #e8f5e8;
  border-radius: 8px;
  text-align: center;
  border: 2px solid #4CAF50;
}

.game-result h2 {
  color: #2e7d32;
  margin-bottom: 15px;
}

.game-result button {
  padding: 10px 20px;
  background-color: #4CAF50;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 16px;
  transition: background-color 0.3s;
}

.game-result button:hover {
  background-color: #45a049;
}

@media (max-width: 768px) {
  .room-controls {
    flex-direction: column;
    align-items: stretch;
  }
  
  .room-controls input {
    max-width: none;
  }
  
  .room-controls button {
    width: 100%;
    margin-bottom: 10px;
  }
  
  .card {
    width: 60px;
    height: 80px;
    font-size: 18px;
  }
  
  .actions {
    flex-direction: column;
  }
  
  .actions button {
    width: 100%;
  }
}
</style>
