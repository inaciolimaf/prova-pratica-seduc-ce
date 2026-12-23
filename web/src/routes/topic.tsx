import { screen } from "../lib/screen";
import { TopicScreen } from "../modules/topics";

export const Screen = screen("/temas/$subject/$kind/$index", TopicScreen);
