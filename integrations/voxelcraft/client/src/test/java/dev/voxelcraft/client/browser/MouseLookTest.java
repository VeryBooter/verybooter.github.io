package dev.voxelcraft.client.browser;

import dev.voxelcraft.client.GameClient;
import dev.voxelcraft.client.platform.InputState;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.assertEquals;

class MouseLookTest {
    @Test
    void mouseTurnDoesNotMultiplyAcrossPhysicsSubsteps() throws Exception {
        try (GameClient game = new GameClient()) {
            InputState input = new InputState();
            for (double frameSeconds : new double[] {0.01, 0.1}) {
                float before = game.playerController().yaw();
                input.onMouseDelta(10, 0);
                game.tick(input, frameSeconds);
                assertEquals(2.8, game.playerController().yaw() - before, 0.01);
                input.endFrame();
            }
        }
    }
}
